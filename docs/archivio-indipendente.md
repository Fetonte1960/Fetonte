# Archivio indipendente di Fetonte

Il repository Fetonte1960/Fetonte rimane il solo sorgente, e il dominio fetonte.it conserva la sua configurazione CNAME e il workflow di produzione. Non rimuovere il dominio dal sito esistente.

Per il secondo sito, creare un repository pubblico dedicato **Fetonte-archivio**, senza dominio personalizzato, nello stesso account. In Settings → Pages scegliere GitHub Actions. Il repository originale è pubblico, quindi il workflow di archivio non richiede token personali, segreti o credenziali Aruba. Nel nuovo repository creare il file `.github/workflows/archive.yml` con:

```yaml
name: Aggiorna archivio Fetonte
on:
  workflow_dispatch:
  schedule:
    - cron: '17 4 * * 1'
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  archive:
    uses: Fetonte1960/Fetonte/.github/workflows/publish-archive.yml@main
    with:
      source_ref: main
      archive_url: https://fetonte1960.github.io/Fetonte-archivio
```

Eseguire manualmente il workflow la prima volta. Dopo il deploy verificare apertura del riepilogo, due mappe, schede, immagini, collegamenti biblici, playlist e assenza di redirect verso il dominio personalizzato. Solo dopo tale verifica pubblicare il nuovo link nella descrizione del video:

https://fetonte1960.github.io/Fetonte-archivio/eventi-fetonte/

Il build converte gli URL interni assoluti verso la base dell'archivio, conserva i link relativi e i link esterni, e non copia CNAME. Il workflow principale non viene cambiato. Gli aggiornamenti dell'archivio avvengono settimanalmente e su richiesta. GitHub può disabilitare esecuzioni programmate per inattività; l'ultima versione pubblicata resta disponibile fintanto che repository e Pages sono attivi, indipendentemente da Aruba. Nessun servizio gratuito garantisce conservazione perpetua: conservare anche una copia locale e valutare una persona di fiducia come collaboratore del repository.
