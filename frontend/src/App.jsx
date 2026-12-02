import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'

import CompanyDetails from './components/CompanyDetails.jsx'
import useCompanyAnnotations, { getCompanyId } from './api/useCompanyAnnotations.js'
import LeadsView from './views/LeadsView.jsx'
import SearchView from './views/SearchView.jsx'
import './App.css'
import './forms.css'

function AppLayout() {
    const location = useLocation()
    const isLeadsRoute = location.pathname.replace(/\/+$/, '') === '/leads'
    const [selectedCompany, setSelectedCompany] = useState(null)
    const [notifications, setNotifications] = useState([])
    const selectedCompanyRef = useRef(null)
    const notificationId = useRef(0)
    const notificationRegion = useRef(null)
    const notificationFocusReturns = useRef(new Map())
    const pendingFocusReturn = useRef(null)
    const notifyError = useCallback((message) => {
        if (selectedCompanyRef.current) {
            return
        }

        const id = ++notificationId.current
        notificationFocusReturns.current.set(id, document.activeElement)
        setNotifications(current => [...current, { id, message }])
    }, [])
    const {
        annotations,
        storageError,
        storageReady,
        savingDatabase,
        savingFile,
        loadingFile,
        fileOperationStatus,
        saveCompany,
        saveRawCompanies,
        saveToFile,
        loadFromFile,
        toggleCompanyFlag,
    } = useCompanyAnnotations(notifyError)
    const selectedCompanyId = selectedCompany ? getCompanyId(selectedCompany) : null

    useEffect(() => {
        document.title = isLeadsRoute ? 'Liidit | Yritys Prospektointi' : 'Yritys Prospektointi'
    }, [isLeadsRoute])

    useEffect(() => {
        const region = notificationRegion.current
        if (notifications.length > 0) {
            if (region && typeof region.showPopover === 'function' && !region.matches(':popover-open')) {
                region.showPopover()
            }
        } else if (region?.matches?.(':popover-open')) {
            region.hidePopover()
        }

        if (pendingFocusReturn.current !== null) {
            const dismissedId = pendingFocusReturn.current
            pendingFocusReturn.current = null
            const nextButton = notifications.length > 0
                ? document.querySelector(`[data-notification-dismiss="${notifications[0].id}"]`)
                : null
            const returnTarget = notificationFocusReturns.current.get(dismissedId)
                ; (nextButton ?? returnTarget)?.focus?.()
            notificationFocusReturns.current.delete(dismissedId)
        }
    }, [notifications])

    function dismissNotification(event, id) {
        if (document.activeElement === event.currentTarget) {
            pendingFocusReturn.current = id
        }
        setNotifications(current => current.filter(notification => notification.id !== id))
    }

    function handleSelectCompany(company) {
        selectedCompanyRef.current = company
        setSelectedCompany(company)
    }

    function handleCloseCompany() {
        selectedCompanyRef.current = null
        setSelectedCompany(null)
    }

    function handleSaveToFile() {
        saveToFile().catch(() => { })
    }

    function handleLoadFromFile() {
        loadFromFile().catch(() => { })
    }

    return (
        <>
            <header className="app-header">

                <nav aria-label="Päänavigaatio" className="app-navigation">
                    <ul>
                        <li>
                            <NavLink to="/" end>Haku</NavLink>
                        </li>
                        <li>
                            <NavLink to="/leads">Liidit</NavLink>
                        </li>
                    </ul>
                </nav>
            </header>
            <main id="main-content">
                <h1>{isLeadsRoute ? 'Liidit' : 'Yritys Prospektointi'}</h1>
                <Routes>
                    <Route
                        path="/"
                        element={(
                            <SearchView
                                annotations={annotations}
                                storageReady={storageReady}
                                loadingFile={loadingFile}
                                saveRawCompanies={saveRawCompanies}
                                onError={notifyError}
                                onEdit={handleSelectCompany}
                                onToggleHandled={(id, value) => toggleCompanyFlag(id, 'handled', value)}
                                onToggleLead={(id, value) => toggleCompanyFlag(id, 'lead', value)}
                            />
                        )}
                    />
                    <Route
                        path="/leads"
                        element={(
                            <LeadsView
                                annotations={annotations}
                                storageReady={storageReady}
                                loadingFile={loadingFile}
                                onEdit={handleSelectCompany}
                                onToggleHandled={(id, value) => toggleCompanyFlag(id, 'handled', value)}
                                onToggleLead={(id, value) => toggleCompanyFlag(id, 'lead', value)}
                            />
                        )}
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </main>
            <CompanyDetails
                company={selectedCompany}
                companyId={selectedCompanyId}
                annotation={selectedCompanyId ? annotations[selectedCompanyId] : undefined}
                error={selectedCompany ? storageError : ''}
                onClose={handleCloseCompany}
                onSave={(changes) => saveCompany(selectedCompanyId, changes)}
            />
            <footer className="app-footer">
                <div className="app-footer-status" aria-live="polite">
                    {fileOperationStatus && (
                        <p role="status">{fileOperationStatus.message}</p>
                    )}
                </div>
                <div className="app-footer-actions">
                    <button
                        type="button"
                        onClick={handleLoadFromFile}
                        disabled={!storageReady || savingDatabase || savingFile || loadingFile}
                        aria-label={loadingFile ? 'Ladataan tiedostosta' : 'Lataa tiedostosta'}
                        title={loadingFile ? 'Ladataan tiedostosta' : 'Lataa tiedostosta'}
                    >
                        <span className="fa-solid fa-folder-open" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={handleSaveToFile}
                        disabled={!storageReady || savingDatabase || savingFile || loadingFile}
                        aria-label={savingFile ? 'Tallennetaan tiedostoon' : 'Tallenna tiedostoon'}
                        title={savingFile ? 'Tallennetaan tiedostoon' : 'Tallenna tiedostoon'}
                    >
                        <span className="fa-solid fa-floppy-disk" aria-hidden="true" />
                    </button>
                </div>
            </footer>
            <div
                ref={notificationRegion}
                popover="manual"
                className="app-notifications"
                hidden={notifications.length === 0}
                role="region"
                aria-label="Ilmoitukset"
            >
                {notifications.map(notification => (
                    <div className="app-notification" key={notification.id}>
                        <p role="alert">{notification.message}</p>
                        <button
                            type="button"
                            data-notification-dismiss={notification.id}
                            aria-label="Sulje ilmoitus"
                            onClick={event => dismissNotification(event, notification.id)}
                        >
                            Sulje
                        </button>
                    </div>
                ))}
            </div>
        </>
    )
}

function App() {
    return <AppLayout />
}

export default App
