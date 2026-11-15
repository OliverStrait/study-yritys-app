function ResultLine({ data }) {
    const pos = data.positions[0]
    return (
        <tr>
            {/* TODO Epätasainen data. Osalla osoitteella on protokolla nimi ja osalla ei ole. */}
            <td className="title "><a className='fa fa-external-link' target="_blank" href={data.website} >{data.nimi} </a></td>
            <td>
                <address><a target="_blank" href={"https://www.google.com/search?q=" + pos?.osoite + ", " + pos?.kaupunki}> {pos?.osoite}, {pos?.kaupunki}</a></address>
            </td>
            <td style={{ fontSize: ".8em" }}>{data.toimiala} ({data.toimialakoodi})</td>
            <td > {data.registrationDate} </td>
        </tr>
    )
}

function ResultList({ result }) {
    return (
        <div className="result-table-wrap">
            <table className="result-table">
                <thead>
                    <tr>
                        <th scope="col">Nimi</th>
                        <th scope="col">Osoite</th>
                        <th scope="col">Toimiala</th>
                        <th scope="col">Perustettu</th>
                    </tr>
                </thead>
                <tbody>
                    {result.map(obj => <ResultLine key={obj.Y_tunnus} data={obj} />)}
                </tbody>
            </table>
        </div>
    )
}

export default ResultList
