# API backend study for MongoDb

## Goals 
- Flexible system which is easily modifiable to append or remove different bussiness requirements.
    - Using different functional-style abstract processors for Data and Schema validation pipelines.
    
## Subsystems

### Pagination
- Query total result count is cached in server memory. Having limited memory impact, but get atleast 1000 time time-performance.
- Paginated query is fetched from database every time.

## External documents:

- [RFC7808](https://www.rfc-editor.org/rfc/rfc7807.html) Design for error messages in HTTP API.
- (Geospatial MOngoDB](https://www.mongodb.com/docs/manual/geospatial-queries/) MongoDb has geospatial functionality to find results in WGS84-system. 

## NOTES
### Geodata Api webCrawler.
- Avoin rajapinta ei todellakaan tykkää datan hakemisesta nopealla syötteellä ja ohjelma merkataan kohtalaisen nopeasti web crawleriksi ja 429, Too Many request palautetaan
    - Tästä syystä mitään devaukseen liittyviä virheitä ei voi iteraativisesti tehdä, jolloin tulokset jää kiinni tunnistus ohjelmien hampaisiin.
### GEODATA hakeminen tietokannasta
- https://www.mongodb.com/docs/manual/geospatial-queries/



# Installation

## Run with Docker

The application container serves both the React interface and the API. It connects to a MongoDB instance that you provide separately.

1. Copy `backend/template.env` to `backend/.env` and set `MONGODB_URI_Y` and `MONGODB_COLLECTION_Y`.
2. Set `MONGODB_URI_Y` to an address reachable from the container. For MongoDB on the host machine, Docker Desktop users can use `host.docker.internal` instead of `localhost`.
3. Build and start the application from the repository root:

   ```sh
   docker compose up --build
   ```

Open [http://localhost:5657](http://localhost:5657). Set `APP_PORT` in the shell or a root `.env` file to publish another host port. Keep `backend/.env` local; it is not included in the Docker image.

To build and run the image without Compose:

```sh
docker build -t study-mongo-app .
docker run --rm -p 5657:5657 --env-file backend/.env study-mongo-app
```

## Import PRH company data

Run the importer from the repository root. By default, it downloads the latest PRH company archive and imports it into `yritysrekisteri.tekninen_copy_v2` on the local MongoDB server:

```sh
node backend/scripts/import-prh-companies.js
```

To use a ZIP file that has already been downloaded:

```sh
node backend/scripts/import-prh-companies.js --archive backend/scripts/all_companies_20261126.zip
```

MongoDB URI, database, and collection can be overridden with CLI options:

```sh
node backend/scripts/import-prh-companies.js --mongoURI mongodb://localhost:27017 --db_name yritysrekisteri --collection tekninen_copy_v2
```

The importer reports progress during the download and import. It upserts records by business ID; it does not delete database records absent from the archive. Run `node backend/scripts/import-prh-companies.js --help` to see the available options.
