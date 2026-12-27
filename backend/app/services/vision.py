from typing import Dict, Any, Optional, Tuple
import numpy as np
import cv2
from PIL import Image


def analyze_leaf_image(
    image: Image.Image,
    gradcam_map: Optional[np.ndarray] = None,
    is_healthy_prediction: Optional[bool] = None,
) -> Tuple[Dict[str, Any], Image.Image]:
    """
    Performs genuine OpenCV computer-vision leaf tissue analysis:
      1. Separates probable leaf foreground from plain/non-foliage background via HSV.
      2. Measures healthy green foliage vs. chlorotic (yellow) / necrotic (brown/dark) pixels.
      3. Computes image sharpness (Laplacian variance) and brightness quality note.
      4. Generates an overlay visual explanation heatmap:
         - Uses real Grad-CAM map when provided by the Keras CNN.
         - Otherwise uses the real HSV lesion-stress attention map.
    """
    rgb = np.array(image.convert("RGB"))
    h, w, _ = rgb.shape

    # Resize working copy for consistent, fast analysis
    max_dim = 640
    if max(h, w) > max_dim:
        scale = max_dim / float(max(h, w))
        rgb = cv2.resize(rgb, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)

    # Image quality checks
    blur_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_brightness = float(np.mean(gray))
    quality_notes = []
    if blur_var < 35:
        quality_notes.append("Slightly blurry — closer steady photo recommended")
    if mean_brightness < 55:
        quality_notes.append("Low light detected")
    elif mean_brightness > 215:
        quality_notes.append("Overexposed / bright glare")
    image_quality_note = "; ".join(quality_notes) if quality_notes else "Good"

    # Healthy green foliage mask (HSV OpenCV ranges: H 0-179, S 0-255, V 0-255)
    healthy_green = cv2.inRange(hsv, np.array([28, 35, 30]), np.array([90, 255, 255]))

    # Chlorotic yellow-green / yellow stress tissue
    chlorotic_yellow = cv2.inRange(hsv, np.array([15, 45, 50]), np.array([32, 255, 255]))

    # Necrotic brown / rust / dark lesion tissue
    necrotic_brown = cv2.inRange(hsv, np.array([0, 40, 20]), np.array([20, 255, 190]))

    # Combined probable leaf region
    leaf_mask = cv2.bitwise_or(healthy_green, cv2.bitwise_or(chlorotic_yellow, necrotic_brown))
    kernel = np.ones((5, 5), np.uint8)
    leaf_mask = cv2.morphologyEx(leaf_mask, cv2.MORPH_CLOSE, kernel)
    leaf_mask = cv2.morphologyEx(leaf_mask, cv2.MORPH_OPEN, kernel)

    total_pixels = float(rgb.shape[0] * rgb.shape[1])
    leaf_pixels = float(np.count_nonzero(leaf_mask))
    healthy_pixels = float(np.count_nonzero(cv2.bitwise_and(healthy_green, leaf_mask)))
    affected_mask = cv2.bitwise_or(chlorotic_yellow, necrotic_brown)
    affected_mask = cv2.bitwise_and(affected_mask, leaf_mask)
    affected_pixels = float(np.count_nonzero(affected_mask))

    leaf_coverage_pct = round((leaf_pixels / total_pixels) * 100.0, 2) if total_pixels > 0 else 0.0
    if leaf_pixels > 0:
        affected_area_pct = round((affected_pixels / leaf_pixels) * 100.0, 2)
        green_health_score = round((healthy_pixels / leaf_pixels) * 100.0, 2)
    else:
        affected_area_pct = 0.0
        green_health_score = 0.0

    # Severity calculation strictly derived from measured affected tissue %
    if leaf_coverage_pct < 5.0:
        severity_level = "Uncertain"
        severity_score = 0.0
    elif is_healthy_prediction is True and affected_area_pct < 10.0:
        severity_level = "None"
        severity_score = round(affected_area_pct, 1)
    elif affected_area_pct < 8.0:
        severity_level = "Low"
        severity_score = round(min(100.0, affected_area_pct * 2.5), 1)
    elif affected_area_pct < 22.0:
        severity_level = "Moderate"
        severity_score = round(min(100.0, 25.0 + (affected_area_pct - 8.0) * 2.5), 1)
    elif affected_area_pct < 45.0:
        severity_level = "High"
        severity_score = round(min(100.0, 60.0 + (affected_area_pct - 22.0) * 1.2), 1)
    else:
        severity_level = "Critical"
        severity_score = round(min(100.0, 88.0 + (affected_area_pct - 45.0) * 0.25), 1)

    # Visual explanation heatmap
    if gradcam_map is not None:
        heat = cv2.resize(gradcam_map.astype(np.float32), (rgb.shape[1], rgb.shape[0]))
        heat = np.clip(heat, 0.0, 1.0)
        heat_u8 = np.uint8(heat * 255)
        explanation_method = "gradcam_cnn"
    else:
        # Build smooth stress attention map from yellow/brown lesion masks
        stress = np.zeros(rgb.shape[:2], dtype=np.float32)
        stress[chlorotic_yellow > 0] = 0.55
        stress[necrotic_brown > 0] = 1.0
        stress = cv2.bitwise_and(
            np.uint8(stress * 255),
            leaf_mask,
        ).astype(np.float32) / 255.0
        heat = cv2.GaussianBlur(stress, (25, 25), 0)
        max_val = float(heat.max())
        if max_val > 1e-5:
            heat = heat / max_val
        heat_u8 = np.uint8(np.clip(heat, 0.0, 1.0) * 255)
        explanation_method = "opencv_lesion_attention"

    heatmap_bgr = cv2.applyColorMap(heat_u8, cv2.COLORMAP_JET)
    heatmap_rgb = cv2.cvtColor(heatmap_bgr, cv2.COLOR_BGR2RGB)

    # Alpha-blend only where signal is meaningful so the original leaf remains clear
    alpha = (heat_u8.astype(np.float32) / 255.0) * 0.58
    alpha = np.expand_dims(alpha, axis=-1)
    overlay = (rgb.astype(np.float32) * (1.0 - alpha) + heatmap_rgb.astype(np.float32) * alpha)
    overlay = np.clip(overlay, 0, 255).astype(np.uint8)

    metrics = {
        "leaf_coverage_pct": leaf_coverage_pct,
        "affected_area_pct": affected_area_pct,
        "green_health_score": green_health_score,
        "severity_level": severity_level,
        "severity_score": severity_score,
        "explanation_method": explanation_method,
        "image_quality_note": image_quality_note,
        "blur_variance": round(blur_var, 1),
        "mean_brightness": round(mean_brightness, 1),
    }
    return metrics, Image.fromarray(overlay)
