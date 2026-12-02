import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import CompanyDetails from '../src/components/CompanyDetails.jsx'
import ResultList from '../src/components/ResultList.jsx'

const companies = [
    {
        y_tunnus: '1234567-8',
        nimi: 'Example Oy',
        yhtiomuoto: 'Osakeyhtiö',
        toimiala: 'Ohjelmointi',
        toimialakoodi: '62100',
        registrationDate: '2020-01-01',
        positions: [{ osoite: 'Example street 1', kaupunki: 'Helsinki' }],
    },
    {
        y_tunnus: '8765432-1',
        nimi: 'Checked Oy',
        positions: [{ osoite: 'Other street 2', kaupunki: 'Turku' }],
    },
]

let originalShowModal
let showModal

beforeEach(() => {
    originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
    showModal = vi.fn(function () {
        this.setAttribute('open', '')
    })
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
        configurable: true,
        value: showModal,
    })
})

afterEach(() => {
    cleanup()
    if (originalShowModal) {
        Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal)
    } else {
        delete HTMLDialogElement.prototype.showModal
    }
})

/** SImulation harness for data. */
function ResultListHarness({ initialAnnotations = {}, storageReady = true }) {
    const [annotations, setAnnotations] = useState(initialAnnotations)
    const [selectedCompany, setSelectedCompany] = useState(null)
    const selectedId = selectedCompany?.y_tunnus

    return (
        <>
            <ResultList
                result={companies}
                annotations={annotations}
                storageReady={storageReady}
                caption="Yrityshaun tulokset"
                onEdit={setSelectedCompany}
                onToggleHandled={(id, handled) => setAnnotations((current) => ({
                    ...current,
                    [id]: { ...current[id], handled },
                }))}
                onToggleLead={(id, lead) => setAnnotations((current) => ({
                    ...current,
                    [id]: { ...current[id], lead },
                }))}
            />
            <CompanyDetails
                company={selectedCompany}
                companyId={selectedId}
                annotation={selectedId ? annotations[selectedId] : undefined}
                onClose={() => setSelectedCompany(null)}
                onSave={vi.fn()}
            />
        </>
    )
}

describe('ResultList', () => {
    it('opens the modification dialog for a company row', () => {
        render(<ResultListHarness />)

        fireEvent.click(screen.getByRole('button', { name: 'Muokkaa yritystä Example Oy' }))

        expect(showModal).toHaveBeenCalledOnce()
        expect(screen.getByRole('dialog')).toHaveAttribute('open')
        expect(screen.getByRole('heading', { name: 'Example Oy (Osakeyhtiö)' })).toBeInTheDocument()
    })

    it('marks a row as handled or a lead', () => {
        render(<ResultListHarness />)

        const handledCheckbox = screen.getByRole('checkbox', { name: 'Merkitse Example Oy käsitellyksi' })
        const leadCheckbox = screen.getByRole('checkbox', { name: 'Merkitse Example Oy liidiksi' })

        fireEvent.click(handledCheckbox)
        fireEvent.click(leadCheckbox)

        expect(handledCheckbox).toBeChecked()
        expect(leadCheckbox).toBeChecked()
    })

    it('hides handled rows by default and shows or hides them when toggled', () => {
        render(<ResultListHarness initialAnnotations={{ '8765432-1': { handled: true } }} />)

        expect(screen.getByRole('button', { name: 'Muokkaa yritystä Example Oy' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Muokkaa yritystä Checked Oy' })).not.toBeInTheDocument()

        const showHandledCheckbox = screen.getByRole('checkbox', { name: 'Näytä Käsitellyt rivit' })
        fireEvent.click(showHandledCheckbox)

        expect(screen.getByRole('button', { name: 'Muokkaa yritystä Checked Oy' })).toBeInTheDocument()
        expect(screen.getByRole('checkbox', { name: 'Merkitse Checked Oy käsitellyksi' })).toBeChecked()

        fireEvent.click(showHandledCheckbox)
        expect(screen.queryByRole('button', { name: 'Muokkaa yritystä Checked Oy' })).not.toBeInTheDocument()
    })

    it('does not open modification when storage is not ready', () => {
        render(<ResultListHarness storageReady={false} />)

        const editButton = screen.getByRole('button', { name: 'Muokkaa yritystä Example Oy' })
        expect(editButton).toBeDisabled()
        expect(screen.queryByRole('dialog')).toBeNull()
    })
})
