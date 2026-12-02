import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import CompanyDetails from '../src/components/CompanyDetails.jsx'

const company = {
    y_tunnus: '1234567-8',
    nimi: 'Example Oy',
    yhtiomuoto: 'Osakeyhtiö',
    toimiala: 'Ohjelmointi',
    toimialakoodi: '62100',
    registrationDate: '2020-01-01',
    lastModified: '2025-03-10',
    website: 'https://example.test',
    positions: [{ osoite: 'Example street 1', postinumero: '00100', kaupunki: 'Helsinki' }],
}

let originalShowModal
let originalClose

beforeEach(() => {
    originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
    originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
        configurable: true,
        value: function () {
            this.setAttribute('open', '')
        },
    })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
        configurable: true,
        value: function () {
            this.removeAttribute('open')
            this.dispatchEvent(new Event('close'))
        },
    })
})

afterEach(() => {
    cleanup()
    if (originalShowModal) {
        Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal)
    } else {
        delete HTMLDialogElement.prototype.showModal
    }
    if (originalClose) {
        Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose)
    } else {
        delete HTMLDialogElement.prototype.close
    }
})

function renderCompanyDetails({ annotation = {}, saveCompany = vi.fn().mockResolvedValue(undefined) } = {}) {
    const onClose = vi.fn()

    function Harness() {
        const [error, setError] = useState('')

        async function handleSave(changes) {
            try {
                await saveCompany(changes)
                setError('')
            } catch (saveError) {
                setError(saveError.message)
                throw saveError
            }
        }

        return (
            <CompanyDetails
                company={company}
                companyId={company.y_tunnus}
                annotation={annotation}
                error={error}
                onClose={onClose}
                onSave={handleSave}
            />
        )
    }

    return { ...render(<Harness />), onClose, saveCompany }
}

describe('CompanyDetails', () => {
    it('shows company details in the modification dialog', () => {
        renderCompanyDetails()

        expect(screen.getByRole('dialog')).toHaveAttribute('open')
        expect(screen.getByRole('heading', { name: 'Example Oy (Osakeyhtiö)' })).toBeInTheDocument()
        expect(screen.getByText('1234567-8')).toBeInTheDocument()
        expect(screen.getByText('Example street 1, 00100, Helsinki')).toBeInTheDocument()
        expect(screen.getByText('Ohjelmointi')).toBeInTheDocument()
        expect(screen.getByText('2020-01-01')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'https://example.test' })).toHaveAttribute(
            'href',
            'https://example.test',
        )
    })

    it('saves edited notes and checked/lead states', async () => {
        const saveCompany = vi.fn().mockResolvedValue(undefined)
        const { container } = renderCompanyDetails({
            annotation: { notes: 'Existing note', handled: false, lead: true },
            saveCompany,
        })

        const notes = screen.getByRole('textbox', { name: 'Omat muistiinpanot' })
        const handled = screen.getByRole('checkbox', { name: 'Käsitelty' })
        const lead = screen.getByRole('checkbox', { name: 'Liidi' })

        expect(notes).toHaveValue('Existing note')
        expect(handled).not.toBeChecked()
        expect(lead).toBeChecked()

        fireEvent.change(notes, { target: { value: 'Updated note' } })
        fireEvent.click(handled)
        fireEvent.click(lead)

        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Tallenna' }))
        })

        expect(saveCompany).toHaveBeenCalledWith({
            notes: 'Updated note',
            handled: true,
            lead: false,
        })
        await waitFor(() => expect(container.querySelector('dialog')).not.toHaveAttribute('open'))
    })

    it('displays save errors and keeps the dialog open', async () => {
        const saveCompany = vi.fn().mockRejectedValue(new Error('quota exceeded'))
        renderCompanyDetails({ saveCompany })

        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Tallenna' }))
        })

        expect(await screen.findByRole('alert')).toHaveTextContent('quota exceeded')
        expect(screen.getByRole('dialog')).toHaveAttribute('open')
    })
})
