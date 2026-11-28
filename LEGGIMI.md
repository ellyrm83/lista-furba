# Lista Furba – versione autonoma

Funziona senza Claude: GitHub Pages per l'indirizzo, Firebase (lo stesso progetto gratuito di InTurno) per condividere la spesa.
Niente account: il link contiene un codice segreto di famiglia (`?f=...`). Chi ha il link vede e modifica la stessa spesa.

## Da fare una volta
1. Firebase → Firestore Database → **Regole**: incolla il blocco di `regole-firebase.txt` subito prima delle ultime due `}` e premi **Pubblica**.
2. Apri l'app, vai su **Altro → Link per la famiglia → Invia su WhatsApp** e mandalo a Fabio.
3. Per portare i dati attuali: nella versione dentro Claude **Altro → Backup JSON**, poi qui **Altro → Importa backup**.

## Cosa non c'è fuori da Claude
La lettura automatica delle foto (pagine di volantino, scontrini, codici a barre): i pulsanti sono nascosti.
I volantini li aggiorna Claude ogni mattina in `volantini.json` e nella cartella `img/`.
