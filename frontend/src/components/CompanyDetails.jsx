import { useEffect, useRef, useState } from 'react'

function CompanyDetails({ company, companyId, annotation, error, onClose, onSave }) {
    const dialogRef = useRef(null)
    const position = company?.positions?.[0] ?? {}
    const registrationDate = company?.registrationDate || company?.rekisteroity
    const lastModified = company?.lastModified || company?.muokattu
    const [notes, setNotes] = useState('')
    const [handled, setHandled] = useState(false)
    const [lead, setLead] = useState(false)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        const dialog = dialogRef.current
        if (company && dialog && !dialog.open) {
            dialog.showModal()
        } else if (!company && dialog?.open) {
            dialog.close()
        }
    }, [company])

    useEffect(() => {
        setNotes(annotation?.notes ?? '')
        setHandled(Boolean(annotation?.handled))
        setLead(Boolean(annotation?.lead))
    }, [annotation, companyId])

    async function handleSubmit(event) {
        event.preventDefault()
        setSaving(true)
        try {
            await onSave({ notes, handled, lead })
            dialogRef.current?.close()
        } catch {
            // The parent displays the storage error while keeping the editor open.
        } finally {
            setSaving(false)
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="company-dialog"
            aria-labelledby="company-dialog-title"
            onClose={onClose}
        >
            {company && (
                <>
                    <section>
                        <header className="company-dialog-header">
                            <div>
                                <h2 id="company-dialog-title">{company.nimi || 'Yrityksen tiedot'} {`(${company.yhtiomuoto ?? ""})`}</h2>
                                <p>{company.y_tunnus ?? company.Y_tunnus ?? companyId}</p>
                            </div>
                            <button
                                type="button"
                                className="company-dialog-close"
                                onClick={() => dialogRef.current?.close()}
                                aria-label="Sulje muokkausikkuna"
                            >
                                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                            </button>
                        </header>
                        <dl className="company-details">

                            <dt>Osoite</dt>
                            <dd>
                                {[position.osoite, position.postinumero, position.kaupunki]
                                    .filter(Boolean)
                                    .join(', ') || 'Ei ilmoitettua osoitetta'}
                            </dd>

                            <dt>Toimiala</dt>
                            <dd>{company.toimiala || 'Ei ilmoitettua toimialaa'}</dd>

                            <dt>Perustettu</dt>
                            <dd>{registrationDate || 'Ei ilmoitettua päivämäärää'}</dd>


                            {company.website && (
                                <>
                                    <dt>Verkkosivusto</dt>
                                    <dd>
                                        <a href={company.website} target="_blank" rel="noreferrer">
                                            {company.website}
                                        </a>
                                    </dd>
                                </>
                            )}
                        </dl>
                        <details>
                            <summary>Tekniset yksityiskohdat</summary>

                            <dl className="company-details">
                                {company.toimialakoodi && (
                                    <div>
                                        <dt>Toimialakoodi</dt>
                                        <dd>{company.toimialakoodi}</dd>
                                    </div>
                                )}
                                {lastModified && (
                                    <div>
                                        <dt>Viimeksi muokattu</dt>
                                        <dd>{lastModified}</dd>
                                    </div>
                                )}
                                {company.yhtiomuoto && (
                                    <div>
                                        <dt>Yhtiömuoto</dt>
                                        <dd>{company.yhtiomuoto}</dd>
                                    </div>
                                )}
                            </dl>
                        </details>
                    </section>
                    <form className="company-notes-form" onSubmit={handleSubmit}>
                        <div className="company-note-field">
                            <label htmlFor="company-notes">Omat muistiinpanot</label>
                            <textarea
                                id="company-notes"
                                name="notes"
                                value={notes}
                                onChange={(event) => setNotes(event.target.value)}
                                rows="5"
                                autoFocus
                            />
                        </div>
                        <fieldset className="company-status-options">
                            <legend>Yrityksen tila</legend>
                            <label>
                                <input
                                    type="checkbox"
                                    name="handled"
                                    checked={handled}
                                    onChange={(event) => setHandled(event.target.checked)}
                                />
                                Käsitelty
                            </label>
                            <label>
                                <input
                                    type="checkbox"
                                    name="lead"
                                    checked={lead}
                                    onChange={(event) => setLead(event.target.checked)}
                                />
                                Liidi
                            </label>
                        </fieldset>
                        {error && <p className="company-storage-error" role="alert">{error}</p>}
                        <div className="company-dialog-actions">
                            <button type="button" onClick={() => dialogRef.current?.close()}>
                                Peruuta
                            </button>
                            <button type="submit" disabled={saving}>
                                {saving ? 'Tallennetaan...' : 'Tallenna'}
                            </button>
                        </div>
                    </form>
                </>
            )
            }
        </dialog >
    )
}

export default CompanyDetails
