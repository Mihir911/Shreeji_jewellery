export default function TaxonomyTab({
  kind,
  title,
  items,
  form,
  saving,
  setForm,
  onAdd,
  onRename,
  onToggle,
  onRemove,
}) {
  const label = kind === "categories" ? "Category" : "Collection";
  return (
    <section className="tabpage on">
      <div className="panel">
        <h3>{title}</h3>
        <p className="note">Rename labels freely; stable IDs and slugs stay unchanged.</p>
        <form onSubmit={onAdd}>
          <label htmlFor={`${kind}-name`}>{label} Name</label>
          <input
            id={`${kind}-name`}
            value={form}
            maxLength={160}
            autoComplete="off"
            onChange={(event) => setForm(event.target.value)}
          />
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Saving…" : `Add ${label}`}
          </button>
        </form>
        <div className="taxonomy-list">
          {items.length ? items.map((item) => (
            <div className="taxonomy-row" key={`${item.id}-${item.name}`}>
              <input
                aria-label={`${label} name`}
                defaultValue={item.name}
                maxLength={160}
                onBlur={(event) => onRename(item.id, event.target.value)}
              />
              <span className="slug">/{item.slug}/</span>
              <button className="btn" type="button" disabled={saving} onClick={() => onToggle(item.id)}>
                {item.published ? "Hide" : "Publish"}
              </button>
              <button className="btn" type="button" disabled={saving} onClick={() => onRemove(item.id)}>
                Remove
              </button>
            </div>
          )) : <div className="empty">No {kind} yet.</div>}
        </div>
      </div>
    </section>
  );
}
