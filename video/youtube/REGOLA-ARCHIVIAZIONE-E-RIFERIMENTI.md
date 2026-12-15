# Regola per l’archiviazione e il riferimento ai video

## Obiettivo

L’archivio pubblico Git `video/youtube/` è il riferimento per trovare e citare i video di Fetonte. Deve permettere di preparare introduzioni e sintesi comprensibili da sole e indirizzare lo spettatore alla lezione già svolta, senza ripeterla.

## Una cartella per video, senza riordino in blocco

- Crea una cartella con ID stabile per ogni video nuovo. Per un video già archiviato in modo disordinato, sistemalo quando viene effettivamente ripreso o citato. Cerca prima l’ID e i materiali esistenti; non creare doppioni.
- Nella cartella conserva un `README.md` con **titolo**, **link al singolo video** e **descrizione**. Distingui la descrizione pubblicata da una proposta di revisione. Conserva inoltre la **locandina** e la **trascrizione originale**, con minutaggi se disponibili. Segnala ciò che manca o non è verificato.
- Aggiorna l’indice generale con il link alla cartella e i temi trattati. Durante il riordino mantieni funzionanti i rimandi esistenti. Non aprire una migrazione generale per completare un singolo riferimento.

## Come citare e rivedere

- Per ogni affermazione sostanziale, usa il **dossier e la sezione precisa** per controllarne la coerenza con il modello. Per il rimando allo spettatore, usa la **trascrizione** per verificare che il video sviluppi davvero quel punto; indica titolo, link e, se utile, locandina e minuto.
- **Introduzioni con rimandi: non generare un testo nuovo.** Per ogni video richiamato in presentazione, abbina la locandina e il link a la sua descrizione YouTube e riportane integralmente nel parlato la parte narrativa, senza tagli o riscritture. La trascrizione del video serve a verificare che la descrizione sia fedele al contenuto, non a sostituirla come testo dell’introduzione. Se la descrizione manca o non è adeguata, segnalalo e rivedi prima la descrizione, distinguendo la bozza dal testo pubblicato. Una volta pubblicata l’introduzione, prevedi il rimando di ritorno nelle descrizioni pertinenti.
- Richiama questa regola nella **Nota per l’AI** dei nuovi copioni, senza copiarla per intero. Lo svolgimento del testo resta sotto la guida di Diego, un capitolo alla volta.

- **Nel parlato:** leggi integralmente la parte narrativa della descrizione. Link e righe di servizio come «Mappa e dossier di approfondimento» restano nella descrizione scritta e non vanno recitati.

- **Dopo l’ultimo video della rassegna:** aggiungi una sola frase da recitare che inviti a ritrovare il video citato nella schermata finale. Se i rimandi sono più di uno, usa il plurale solo per quelli effettivamente collegati. Tieni nelle note per l’AI e il montaggio l’indicazione di inserire e controllare il collegamento prima della pubblicazione; non leggere quella nota.

## Flusso operativo per le locandine

Quando si riprende un video, rivedere descrizione e locandina insieme, senza una revisione generale di tutto l’archivio.

1. Se la locandina esistente è adatta, riusarla senza caricarla di nuovo.
2. Se ne serve una nuova, l’AI la realizza con il generatore di immagini e consegna il file a Diego. Non sostituirla con un SVG per comodità di caricamento.
3. Se va conservata su Git, Diego carica il file una volta nella cartella del video. L’AI collega quel file alla pagina di regia e lo riusa nei video successivi senza duplicarlo.

## Cartografia durante il parlato

Quando il parlato non sta citando un testo specifico o presentando un video da richiamare, usa una mappa pertinente al territorio di cui si parla. Parti dalle basi cartografiche già create per Fetonte; ritaglia l’area e mostra solo i riferimenti utili. Indica quando le coste sono moderne. Aggiungi frecce o traiettorie solo se servono, distinguendo le ipotesi dalla geografia. Nelle note per l’AI indica la frase che fa partire la schermata; non recitare questa istruzione.

## Sito per realizzazione video

È un **sito di servizio per la regia**: serve a produrre il video velocemente, non a offrire allo spettatore una pagina di approfondimento. Può essere pubblico su Fetonte.it senza essere inserito nella navigazione del sito.

Video e video-progetti convivono in `video/youtube/`. La cartella identifica l’argomento; la sua sottocartella `regia/` ospita solo le schermate necessarie al montaggio in diretta, con rimandi alle locandine e alle mappe già disponibili. Per registrare, apri il link diretto nel browser e cattura la pagina con OBS. La copia locale è un ripiego per lavorare offline. Note riservate e dossier privati non entrano nell’archivio pubblico.

## Voce standard per i video

- **Motore:** Microsoft Edge TTS. **Voce:** Diego Neural, italiano `it-IT-DiegoNeural`. **Velocità:** `-6%`, come nella prova approvata sul modello locale del diluvio. **Formato di consegna:** MP3.
- Al comando **«genera la voce»**, passa al sintetizzatore soltanto il testo approvato sotto **«Da recitare»**, nell’ordine previsto e parola per parola. Escludi titoli di servizio, istruzioni di regia, link, citazioni bibliografiche non destinate alla lettura e bozze.
- **«Recita tu»** è una prova di lettura dello stesso parlato: non è un ordine di generare il file. Se la voce standard non è disponibile, segnalalo prima di sostituirla.

## Appendice — Nota per l’AI del video sul diluvio di Noè

**Obiettivo.** Preparare un video introduttivo sugli *Effetti del diluvio di Noè nel Mediterraneo, intorno al 2100 a.C.* Lo spettatore deve capire il filo del nuovo video anche se non ha visto i precedenti. Per richiamare le lezioni già pubblicate, leggi integralmente la parte narrativa delle loro descrizioni, abbinati alle locandine.

1. **Censisci i video pertinenti.** Per ciascuno raccogli titolo, link, locandina e trascrizione. Distingui i materiali disponibili da quelli mancanti.
2. **Classifica le trascrizioni per argomento.** Per ogni passaggio utile annota che cosa sviluppa, dove si trova nel video (minuto, se disponibile) e a quale sezione del dossier rimanda. La locandina aiuta lo spettatore a riconoscere la lezione; la trascrizione serve a verificare che tratti davvero quel punto.
3. **Scrivi sotto la guida di Diego, un capitolo alla volta.** Per ogni affermazione sostanziale, verifica la coerenza con il modello nella sezione citata del dossier. Per i rimandi introduttivi, riportane per intero la parte narrativa, parola per parola e abbinala a titolo, link e locandina. Se manca un riscontro, segnalalo senza colmarlo a memoria.
