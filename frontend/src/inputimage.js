import axios from "axios";
import { useState } from "react";

export function InputImage() {
  const [imageUrl, setImageUrl] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [fileobj, setFileobj] = useState(null);
  const [imagetoshow, setImagetoshow] = useState(null);
  const [loading, setLoading] = useState(false);
  const [related, setRelated] = useState({});

  // ✅ Use environment variable (fallback to localhost for local testing)
  const backendURL = "https://backendimg-panw.onrender.com" || "http://localhost:5000";

  async function predictImage() {
    setLoading(true);
    setPrediction(null);
    setRelated({});
    setImagetoshow(imageUrl);

    try {
      const response = await axios.post(`${backendURL}/predict`, { imageUrl });
      const predictions = response.data.predictionresult;
      setPrediction(predictions);

      const topConcepts = predictions.slice(0, 5);
      const relatedImages = {};

      await Promise.all(
        topConcepts.map(async (item) => {
          try {
            const res = await axios.get(`${backendURL}/predict/related-images/${item.name}`);
            relatedImages[item.name] = res.data.images;
          } catch (err) {
            relatedImages[item.name] = [];
          }
        })
      );

      setRelated(relatedImages);
    } catch (error) {
      console.error("Error during prediction:", error);
      setPrediction([{ name: "Error", value: 0 }]);
    } finally {
      setLoading(false);
    }
  }

  async function uploadImage() {
    if (!fileobj) {
      alert("Please select a file first");
      return;
    }

    // Preview image
    const reader = new FileReader();
    reader.onload = () => setImagetoshow(reader.result);
    reader.readAsDataURL(fileobj);

    const formData = new FormData();
    formData.append("image", fileobj);

    setLoading(true);
    setPrediction(null);
    setRelated({});

    try {
      const response = await axios.post(`${backendURL}/predict/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const predictions = response.data.predictionresult;
      setPrediction(predictions);

      const topConcepts = predictions.slice(0, 5);
      const relatedImages = {};

      await Promise.all(
        topConcepts.map(async (item) => {
          try {
            const res = await axios.get(`${backendURL}/predict/related-images/${item.name}`);
            relatedImages[item.name] = res.data.images;
          } catch {
            relatedImages[item.name] = [];
          }
        })
      );
      setRelated(relatedImages);
    } catch (error) {
      console.error("Error during prediction:", error);
      setPrediction([{ name: "Error", value: 0 }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="input-image-container">
      <h2> 🖼️ Image Recognition</h2>

      <div className="input-controls">
        <div>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => e.target.files.length && setFileobj(e.target.files[0])}
          />
          <button onClick={uploadImage}>Upload Image</button>
        </div>
        <h3>OR</h3>
        <div>
          <input
            type="text"
            placeholder="Enter image URL"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />
          <button onClick={predictImage}>Upload from URL</button>
        </div>
      </div>

      {imagetoshow && (
        <div className="image-preview">
          <img src={imagetoshow} alt="Preview" />
        </div>
      )}

      {loading && <p className="loading-text">🔄 Analyzing image...</p>}

      {!loading && prediction && prediction.length > 0 && (
        <div>
          <h2 style={{ textAlign: "center", marginBottom: 20 }}>Related Results</h2>
          {prediction.slice(0, 5).map((item, index) => (
            <div key={index} className="prediction-card">
              <h3>
                {item.name} ({(item.value * 100).toFixed(1)}%)
              </h3>
              <div className="related-images">
                {related[item.name]?.length ? (
                  related[item.name].map((base64Img, i) => (
                    <img key={i} src={base64Img} alt={item.name} />
                  ))
                ) : (
                  <p className="no-related">No related images found</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
