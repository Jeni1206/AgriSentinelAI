import os
from typing import Dict, Any, Optional, Tuple
import numpy as np
from PIL import Image

from app.config import MODEL_PATH, MODEL_DOWNLOAD_URL, resolve_model_path
from app.data.class_names import CLASS_NAMES


class PlantDiseaseModelService:
    """
    Preserves the exact Keras CNN inference contract from the original backend/app.py:
      - Input shape: (1, 160, 160, 3)
      - Color space: RGB
      - Pixel range: raw 0-255 (NOT normalized)
      - Output classes: 39 PlantVillage classes in exact CLASS_NAMES order

    Never fabricates predictions when TensorFlow or the .keras weights file are absent.
    """

    def __init__(self) -> None:
        self._model = None
        self._tf = None
        self._load_error: Optional[str] = None
        self._attempted_load = False
        self._model_path = resolve_model_path()

    def _ensure_loaded(self) -> bool:
        if self._model is not None:
            return True
        self._model_path = resolve_model_path()
        if not os.path.isfile(self._model_path):
            self._load_error = (
                f"Trained model file not found at '{self._model_path}'. "
                f"Download plant_disease_recog_model_pwp.keras (~203 MB) from {MODEL_DOWNLOAD_URL}."
            )
            return False

        try:
            import tensorflow as tf  # type: ignore
            self._tf = tf
            self._model = tf.keras.models.load_model(self._model_path)
            self._load_error = None
            self._attempted_load = True
            return True
        except ImportError:
            self._load_error = (
                "TensorFlow is not installed in the active Python environment. "
                "Install tensorflow==2.17.0 in a Python 3.10–3.12 virtual environment to enable live CNN inference."
            )
            self._attempted_load = True
            return False
        except Exception as exc:
            self._load_error = f"Failed to load Keras model: {exc}"
            self._attempted_load = True
            return False

    def get_status(self) -> Dict[str, Any]:
        self._model_path = resolve_model_path()
        file_exists = os.path.isfile(self._model_path)
        tf_installed = False
        tf_version = None
        try:
            import tensorflow as tf  # type: ignore
            tf_installed = True
            tf_version = getattr(tf, "__version__", None)
        except ImportError:
            tf_installed = False

        loaded = self._model is not None
        if file_exists and tf_installed and not loaded and not self._attempted_load:
            loaded = self._ensure_loaded()

        return {
            "ready": loaded,
            "model_file_found": file_exists,
            "model_path": self._model_path,
            "model_file_size_mb": round(os.path.getsize(self._model_path) / (1024 * 1024), 2)
            if file_exists
            else 0.0,
            "tensorflow_installed": tf_installed,
            "tensorflow_version": tf_version,
            "num_classes": len(CLASS_NAMES),
            "input_shape": [160, 160, 3],
            "pixel_range": "0-255 (raw, unnormalized)",
            "download_url": MODEL_DOWNLOAD_URL,
            "message": (
                "Keras CNN model loaded and ready for inference."
                if loaded
                else (self._load_error or "Model file or TensorFlow runtime is missing.")
            ),
        }

    def preprocess_image(self, image: Image.Image) -> np.ndarray:
        """Exact original preprocessing: RGB, resize 160x160, raw 0-255 float/uint8."""
        if image.mode != "RGB":
            image = image.convert("RGB")
        img = image.resize((160, 160))
        img_array = np.array(img)
        if img_array.ndim == 3 and img_array.shape[-1] == 4:
            img_array = img_array[:, :, :3]
        return np.expand_dims(img_array, axis=0)

    def _find_last_conv_layer(self):
        if self._model is None or self._tf is None:
            return None
        for layer in reversed(self._model.layers):
            if len(layer.output_shape) == 4:
                return layer.name
        return None

    def compute_gradcam(self, img_array: np.ndarray, class_idx: int) -> Optional[np.ndarray]:
        """Compute genuine Grad-CAM activation map if TensorFlow model is loaded."""
        if self._model is None or self._tf is None:
            return None
        try:
            tf = self._tf
            last_conv_name = self._find_last_conv_layer()
            if not last_conv_name:
                return None
            grad_model = tf.keras.models.Model(
                [self._model.inputs],
                [self._model.get_layer(last_conv_name).output, self._model.output],
            )
            with tf.GradientTape() as tape:
                conv_outputs, predictions = grad_model(tf.cast(img_array, tf.float32))
                loss = predictions[:, class_idx]
            grads = tape.gradient(loss, conv_outputs)
            pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
            conv_outputs = conv_outputs[0]
            heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
            heatmap = tf.squeeze(heatmap)
            heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-8)
            return heatmap.numpy()
        except Exception:
            return None

    def predict(self, image: Image.Image) -> Tuple[Optional[Dict[str, Any]], Optional[np.ndarray]]:
        if not self._ensure_loaded():
            return None, None

        processed = self.preprocess_image(image)
        preds = self._model.predict(processed, verbose=0)[0]
        predicted_idx = int(np.argmax(preds))
        confidence = float(preds[predicted_idx])

        top_3_idx = np.argsort(preds)[-3:][::-1]
        top_predictions = [
            {"class": CLASS_NAMES[int(i)], "confidence": float(preds[int(i)])}
            for i in top_3_idx
        ]

        gradcam_map = self.compute_gradcam(processed, predicted_idx)

        result = {
            "class": CLASS_NAMES[predicted_idx],
            "confidence": confidence,
            "top_predictions": top_predictions,
            "gradcam_available": gradcam_map is not None,
        }
        return result, gradcam_map


model_service = PlantDiseaseModelService()
