# Scripts folder

is purely for CLI-functionalities and should be written in that manner that any side-effect creating functions should not be exported and main-loop protected with protection clauses:

```js
if (require.main === module) {
    // Only CLI execution allowed
    main()
}
```

## Import PRH company data

Run the importer from the repository root. By default, it downloads the latest PRH company archive and imports it into `yritysrekisteri.tekninen_copy_v2` on the local MongoDB server:

Run `node backend/scripts/import-prh-companies.js --help` to see the available options.

```sh
node backend/scripts/import-prh-companies.js
```
To use a ZIP file that has already been downloaded:

```sh
node backend/scripts/import-prh-companies.js --archive backend/scripts/all_companies_20261115.zip
```
MongoDB URI, database, and collection can be overridden with CLI options:

```sh
node backend/scripts/import-prh-companies.js --mongoURI mongodb://localhost:27017 --db_name yritysrekisteri --collection tekninen_copy_v2
```