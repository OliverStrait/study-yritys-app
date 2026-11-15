import LocationMap from './LocationMap.jsx'

function SearchForm({ formData, updateInput, toggleWebsite, onSearch, onReset, loading, searched, result, location, onLocationChange, radius, onRadiusChange }) {
    return (
        <form action="/search" method="GET" id="form.yritystieto">
            <fieldset>
                <legend>Sijainti</legend>
                <div className="form-group">
                    <label htmlFor="yritys.kaupunki">Kaupunki</label>
                    <input id="yritys.kaupunki" onChange={updateInput} type="text" name="kaupunki" value={formData?.kaupunki} />
                </div>
                <div className="form-group">
                    <label htmlFor="yritys.osoite">Osoite</label>
                    <input id="yritys.osoite" onChange={updateInput} type="text" name="osoite" value={formData?.osoite} />
                </div>
            </fieldset>

            <fieldset>
                <legend>Tunnisteet</legend>
                <div className="form-group ">
                    <label htmlFor="yritys.nimi">Nimi </label>
                    <input id="yritys.nimi" onChange={updateInput} type="text" name="nimi" value={formData?.nimi} />
                </div>
                <div className="form-group">
                    <label htmlFor="yritys.y_tunnus">Y-tunnus</label>
                    <input id="yritys.y_tunnus" onChange={updateInput} type="text" name="y_tunnus" value={formData?.y_tunnus} />
                </div>
            </fieldset>
            <fieldset className='fill-span'>
                <legend>Tyyppi</legend>
                <div className="form-group">
                    <label htmlFor="yritys.toimiala">Toimiala</label>
                    <input id="yritys.toimiala" onChange={updateInput} type="text" name="toimiala" value={formData?.toimiala} placeholder='Ohjelmointi' />
                </div>
                <div className="form-group">
                    <label htmlFor="yritys.toimialakoodi" >Toimialakoodi</label>
                    <input id="yritys.toimialakoodi" onChange={updateInput} type="text" name="toimialakoodi" value={formData?.toimialakoodi} placeholder='62100' />
                </div>
                <div className="form-group">
                    <label htmlFor="yritys.yhtiomuoto">Yhtiömuoto</label>
                    <input id="yritys.yhtiomuoto" onChange={updateInput} type="text" name="yhtiomuoto" value={formData?.yhtiomuoto} />
                </div>
            </fieldset>
            <fieldset className='fill-span' name="yritys.website">
                <div className=" fill-span">
                    <label htmlFor="yritys.website">Vain nettisivulliset</label>
                    <input onChange={toggleWebsite} type="checkbox" name="website" id="yritys.website" checked={formData?.website} />
                </div>
            </fieldset>
            <fieldset className="fill-span map-selection">
                <legend>Haun keskipiste ja säde</legend>
                <p className="map-instructions">Klikkaa karttaa valitaksesi haun keskipisteen. Karttarajaus ei vielä vaikuta palvelimen hakutuloksiin.</p>
                <div className="radius-control">
                    <label htmlFor="search-radius">Säde</label>
                    <input
                        id="search-radius"
                        type="range"
                        min="100"
                        max="50000"
                        step="100"
                        value={radius}
                        onChange={(event) => onRadiusChange(Number(event.target.value))}
                        disabled={!location}
                    />
                    <output htmlFor="search-radius">{radius >= 1000 ? `${(radius / 1000).toLocaleString('fi-FI')} km` : `${radius} m`}</output>
                </div>
                {location && (
                    <p className="selected-location">
                        Keskipiste: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                        <button type="button" className="clear-location" onClick={() => onLocationChange(null)}>Poista keskipiste</button>
                    </p>
                )}
                <LocationMap center={location} radius={radius} results={result} onLocationChange={onLocationChange} />
            </fieldset>
            <div className="form-actions fill-span">
                <button onClick={onSearch} type="submit">Etsi</button>
                <button type="reset" onClick={onReset}>Tyhjennä</button>
            </div>

            <div className="form-actions fill-span">
                {loading && !searched ? "Lataa... Lataa" : searched && result.length == 0 ? "Tuloksia ei löytynyt" : ""}
            </div>
        </form>
    )
}

export default SearchForm
