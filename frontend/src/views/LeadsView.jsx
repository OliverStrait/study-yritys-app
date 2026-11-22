import ResultList from '../components/ResultList.jsx'

function LeadsView({
    annotations,
    storageReady,
    loadingFile,
    onEdit,
    onToggleHandled,
    onToggleLead,
}) {
    const leads = Object.values(annotations)
        .filter(annotation => annotation.lead && annotation.raw)
        .map(annotation => annotation.raw)

    if (leads.length === 0) {
        return <p className="empty-leads">Liidejä ei ole vielä merkitty.</p>
    }

    return (
        <div className="result-field">
            <ResultList
                result={leads}
                annotations={annotations}
                storageReady={storageReady && !loadingFile}
                caption="Merkityt liidit"
                onEdit={onEdit}
                onToggleHandled={onToggleHandled}
                onToggleLead={onToggleLead}
            />
        </div>
    )
}

export default LeadsView
