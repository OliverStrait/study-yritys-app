

## All error responses: [400,422, 500 ]
- body 
    ```json
    {
        "title": string <error type>,
        "detail": string <spesific subtype>,
        "invalid_params": [{
            "name": <name of invalid param>,
            "reason": <description reason>
        }]
    }

## /api/yritys
parameters:
-  Kaupunki: string
-  Osoite: string
- Yhtiomuoto: string
- Y_tunnus: string
- Nimi: string
- Toimiala: string
- Toimialakoodi: int
- Rekisterointi_pvm: ISO-DATE
- Website: string
- page: int

### Responses
- 200
    ```json
    {"data": [<result>],
    "meta": {
        "total": <result total>,
        "pages": <result_page_count>
    }}
    ```

- Partially invalid parameter schema is processed. Invalid data is ignored.
- 400. Empty query, invalid parameter schema
- 422. Unprocessable. Correct schema but invalid values.

## /api/yritys/geo
Finds companies with a geocoded position within a radius, ordered by distance.
The radius is specified in kilometers and converted to meters for MongoDB.

### Parameters
- `location`: required `longitude,latitude` pair (for example `24.9384,60.1699`); Leaflet `{lat, lng}` objects are also accepted.
- `radius`: required positive number of kilometers.

### Example
`GET /api/yritys/geo?location=24.9384,60.1699&radius=10`

### Response
- 200: `{"data": [<matching company>, ...]}`
- 422: missing or invalid location/radius.

The first geo search also repairs legacy empty/incorrectly ordered geocoding data before creating the spatial index.