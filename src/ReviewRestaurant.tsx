import React, { useState } from "react";
import { Star } from "lucide-react";

interface ReviewRestaurantProps {
  token: string | null;
  restaurantId: string;
  restaurantName: string;
  onReviewSubmitted: () => void;
}

export const ReviewRestaurant: React.FC<ReviewRestaurantProps> = ({
  token,
  restaurantId,
  restaurantName,
  onReviewSubmitted
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [text, setText] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError("Please write a detailed comment sharing your delivery experience.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`/api/restaurants/${restaurantId}/reviews`, {
        method: "POST",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ rating, text })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to submit review.");
      }

      setSuccess("Thank you! Your feedback has been recorded.");
      setText("");
      setTimeout(() => {
        onReviewSubmitted();
      }, 1500);
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="review-form-box" style={{ padding: "1.5rem", borderRadius: "12px", background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
      <h4 style={{ margin: "0 0 1rem 0", color: "var(--white)", fontSize: "1.05rem", fontWeight: 600 }}>Rate & Review Your Experience</h4>
      <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "-0.5rem", marginBottom: "1.25rem" }}>
        Tell us what you liked about your delivery order from <strong>{restaurantName}</strong>.
      </p>

      {error && (
        <div style={{ color: "var(--danger)", padding: "0.75rem", borderRadius: "8px", background: "rgba(230, 57, 70, 0.1)", marginBottom: "1rem", fontSize: "0.85rem" }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ color: "#2a9d8f", padding: "0.75rem", borderRadius: "8px", background: "rgba(42, 157, 143, 0.1)", marginBottom: "1rem", fontSize: "0.85rem" }}>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem", alignItems: "center" }}>
          <span style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>Your Star Rating:</span>
          <div style={{ display: "flex", gap: "0.25rem" }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(null)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: "0.25rem" }}
              >
                <Star
                  size={24}
                  fill={(hoverRating !== null ? star <= hoverRating : star <= rating) ? "#ffd166" : "none"}
                  color={(hoverRating !== null ? star <= hoverRating : star <= rating) ? "#ffd166" : "var(--text-muted)"}
                  style={{ transition: "all 0.15s ease-in-out" }}
                />
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: "1.25rem" }}>
          <label style={{ display: "block", fontSize: "0.875rem", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Review Details:</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="How was the cooking quality? Was the food hot and packaging tidy? Write your review here..."
            disabled={loading}
            style={{
              width: "100%",
              height: "90px",
              padding: "0.75rem",
              borderRadius: "8px",
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              color: "var(--white)",
              fontSize: "0.875rem",
              resize: "none",
              outline: "none",
              fontFamily: "inherit"
            }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            background: "var(--primary-color)",
            color: "var(--white)",
            border: "none",
            borderRadius: "8px",
            padding: "0.75rem 1.5rem",
            fontSize: "0.875rem",
            fontWeight: 600,
            cursor: "pointer",
            width: "100%",
            transition: "opacity 0.2s"
          }}
        >
          {loading ? "Posting Review..." : "Submit Review"}
        </button>
      </form>
    </div>
  );
};
