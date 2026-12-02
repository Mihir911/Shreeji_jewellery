import { PLACEHOLDER } from "../../app/constants.js";

export default function BannerForm({ form, preview, saving, setForm, onSave, onUpload }) {
  const setField = (field, value) => setForm({ ...form, [field]: value });
  return (
    <div className="panel">
      <h3>Add Banner</h3>
      <form onSubmit={onSave}>
        <label htmlFor="bEyebrow">Eyebrow</label>
        <input id="bEyebrow" value={form.bEyebrow} onChange={(e) => setField("bEyebrow", e.target.value)} autoComplete="off" />
        <label htmlFor="bTitle">Heading</label>
        <input id="bTitle" value={form.bTitle} onChange={(e) => setField("bTitle", e.target.value)} autoComplete="off" />
        <label htmlFor="bSubtitle">Subtitle</label>
        <textarea id="bSubtitle" value={form.bSubtitle} onChange={(e) => setField("bSubtitle", e.target.value)} />
        <label htmlFor="bCta">CTA Text</label>
        <input id="bCta" value={form.bCta} onChange={(e) => setField("bCta", e.target.value)} autoComplete="off" />
        <label htmlFor="bLink">CTA Link</label>
        <input id="bLink" value={form.bLink} onChange={(e) => setField("bLink", e.target.value)} autoComplete="off" />
        <label className="check"><input type="checkbox" checked={form.bPublished} onChange={(e) => setField("bPublished", e.target.checked)} /> Published</label>
        <label htmlFor="bFile">Upload Image</label>
        <input id="bFile" type="file" accept="image/jpeg,image/png,image/webp" onChange={onUpload} />
        <div className="preview" style={{ display: preview ? "block" : "none" }}>
          <img src={preview || PLACEHOLDER} alt="Selected banner preview" />
        </div>
        <button className="btn full" type="submit" disabled={saving}>Add Banner</button>
      </form>
    </div>
  );
}
