export default function ReviewForm({ form, saving, setForm, onSave }) {
  const setField = (field, value) => setForm({ ...form, [field]: value });
  return (
    <div className="panel">
      <h3>Add Customer Review</h3>
      <form onSubmit={onSave}>
        <label htmlFor="rName">Name</label>
        <input id="rName" value={form.rName} onChange={(e) => setField("rName", e.target.value)} autoComplete="off" />
        <label htmlFor="rCity">City</label>
        <input id="rCity" value={form.rCity} onChange={(e) => setField("rCity", e.target.value)} autoComplete="off" required />
        <label htmlFor="rRating">Rating</label>
        <select id="rRating" value={form.rRating} onChange={(e) => setField("rRating", e.target.value)}>
          <option>5</option><option>4</option><option>3</option>
        </select>
        <label htmlFor="rText">Review</label>
        <textarea id="rText" value={form.rText} onChange={(e) => setField("rText", e.target.value)} />
        <div className="note">Only add reviews you can verify. Reviews are saved to MongoDB immediately.</div>
        <button className="btn full" type="submit" disabled={saving}>Add Review</button>
      </form>
    </div>
  );
}
