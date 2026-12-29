// Interface languages. The English text is the key, so a missing translation shows in English.
export const LANGS = { en: 'English', de: 'Deutsch' };

const DE = {
  // General
  'Dart scoring': 'Dart-Zähler', Back: 'Zurück', Cancel: 'Abbrechen', Close: 'Schließen', Home: 'Startseite', Players: 'Spieler', Statistics: 'Statistik', Language: 'Sprache',
  'Removed player': 'Entfernter Spieler', '{game}, straight out': '{game}, Straight Out',
  'This browser is not saving data, so matches will be lost when you close the page.': 'Dieser Browser speichert keine Daten. Alle Spiele gehen verloren, wenn du die Seite schließt.',
  'The saved data could not be read. It has been set aside, and you are starting empty. You can restore a backup under Players.': 'Die gespeicherten Daten waren nicht lesbar. Sie wurden beiseitegelegt, und du beginnst von vorn. Unter „Spieler“ kannst du eine Sicherung laden.',
  // Home
  'New match': 'Neues Spiel', Unfinished: 'Nicht beendet', 'Latest results': 'Letzte Ergebnisse', 'Players and statistics': 'Spieler und Statistik',
  'Play 501, 301, Cricket and other games with up to 8 players on this device. Results and statistics appear here after your first match.': 'Spielt 501, 301, Cricket und andere Spiele mit bis zu 8 Personen auf diesem Gerät. Ergebnisse und Statistik erscheinen hier nach dem ersten Spiel.',
  '{name} won': '{name} hat gewonnen', 'leg {n}': 'Leg {n}', Resume: 'Weiter', Discard: 'Verwerfen',
  // New match
  Game: 'Spielart', Remove: 'Entfernen', 'Remove {name} from this match': '{name} aus diesem Spiel entfernen',
  'The first player throws first, and the start moves on each leg.': 'Wer oben steht, beginnt. Der Anwurf wechselt mit jedem Leg.',
  'Type the name of everyone who is playing, in throwing order.': 'Gib die Namen aller Mitspieler in Wurfreihenfolge ein.',
  'Tap saved players or type new names, in throwing order.': 'Tippe gespeicherte Spieler an oder gib neue Namen ein, in Wurfreihenfolge.', 'Saved players': 'Gespeicherte Spieler', 'Add {name} to this match': '{name} zu diesem Spiel hinzufügen',
  'Player name': 'Name', Add: 'Hinzufügen', 'Shuffle order': 'Reihenfolge mischen', 'Legs to win': 'Legs zum Sieg', 'Fewer legs': 'Weniger Legs', 'More legs': 'Mehr Legs',
  'Double out': 'Double Out', 'Straight out': 'Straight Out', 'Start solo practice': 'Training allein starten', 'Start match': 'Spiel starten', 'Add a player to start': 'Erst Spieler hinzufügen',
  '{name} is already in this match.': '{name} ist schon in diesem Spiel dabei.', 'A match can have up to 8 players.': 'Ein Spiel kann höchstens 8 Spieler haben.', '{name} is already on the list.': '{name} steht schon auf der Liste.',
  '{name} is back, with their old statistics.': '{name} ist zurück, mit der bisherigen Statistik.', '{name} is a saved player, so this match adds to their statistics.': '{name} ist schon gespeichert, dieses Spiel zählt also zur bisherigen Statistik.',
  // Games
  501: '501', 301: '301', Cricket: 'Cricket', Elimination: 'Elimination', Shanghai: 'Shanghai', 'Around the Clock': 'Rund um die Uhr', Killer: 'Killer', 'Halve-It': 'Halbieren',
  'Count up from 0 to exactly 301. Going over ends the turn, and its points do not count. Land exactly on an opponent’s score with any dart and they go back to 0.': 'Zählt von 0 auf genau 301 hoch. Wer darüber kommt, ist überworfen, und die Aufnahme zählt nicht. Triffst du mit einem Dart genau den Punktestand eines Gegners, fällt dieser auf 0 zurück.',
  'In round 1 only the 1 counts, in round 2 only the 2, and so on. The highest total wins. Single, double and treble of the number in one turn is a Shanghai and wins at once.': 'In Runde 1 zählt nur die 1, in Runde 2 nur die 2 und so weiter. Die höchste Summe gewinnt. Single, Double und Triple der Zahl in einer Aufnahme sind ein Shanghai und gewinnen sofort.',
  'Hit 1 to 20 in order, then the bull. Any part of the number counts. Whoever gets there first wins.': 'Trefft die 1 bis 20 der Reihe nach, dann das Bull. Jedes Feld der Zahl zählt. Wer zuerst fertig ist, gewinnt.',
  'First everyone throws one dart for their number, best with the other hand. Hit your own double to become a killer. Killers take a life with each opponent’s double, but lose one if they hit their own. Last one with lives wins.': 'Zuerst wirft jeder einen Dart für die eigene Zahl, am besten mit der schwächeren Hand. Wer das eigene Double trifft, wird Killer. Killer nehmen mit dem Double eines Gegners ein Leben, verlieren aber eins beim eigenen Double. Wer als Letzter noch Leben hat, gewinnt.',
  'Nine rounds: 20, any double, 19, any treble, 18, 17, 16, 15 and bull. Hits add up. Miss with all three darts and your score is halved.': 'Neun Runden: 20, beliebiges Double, 19, beliebiges Triple, 18, 17, 16, 15 und Bull. Treffer werden addiert. Gehen alle drei Darts daneben, wird dein Punktestand halbiert.',
  Rounds: 'Runden', '1 to 7': '1 bis 7', '1 to 20': '1 bis 20', 'Killer needs at least 2 players': 'Killer geht erst ab 2 Spielern',
  'Any double': 'Beliebiges Double', 'Any treble': 'Beliebiges Triple', 'Throw for your number': 'Wirf für deine Zahl', Hit: 'Triff', 'Killer, hit': 'Killer, triff',
  '{dart} does not give a free number, throw again': '{dart} ergibt keine freie Zahl, noch einmal werfen', 'plays for {n}': 'spielt auf die {n}', 'halved, {n} left': 'halbiert, noch {n}', 'Lives: {n}': 'Leben: {n}',
  'round {n} of {m}': 'Runde {n} von {m}', 'tie-break': 'Stechen',
  // Scoring
  'Dartboard. Tap where the dart landed. Use Keys at the top for buttons instead.': 'Dartscheibe. Tippe dorthin, wo der Dart steckt. Oben kannst du auf Tasten umschalten.',
  Undo: 'Zurück', 'Take back the last dart': 'Letzten Dart zurücknehmen', Miss: 'Daneben', 'Miss or other number': 'Daneben oder andere Zahl', Single: 'Single', Double: 'Double', Treble: 'Triple',
  Finish: 'Finish', Bull: 'Bull', bust: 'überworfen', 'Bust. ': 'Überworfen. ', '{name} won leg {n}': '{name} gewinnt Leg {n}', '{n} points': '{n} Punkte', 'legs won': 'Legs gewonnen', Pts: 'Pkt',
  'Back to home': 'Zur Startseite', 'leg {n}, first to {m}': 'Leg {n}, bis {m}', Edit: 'Ändern', 'Edit players in this match': 'Spieler in diesem Spiel ändern', Keys: 'Tasten', Board: 'Scheibe',
  '{name} to throw, {n}': '{name} wirft, {n}', '{dart} removed': '{dart} zurückgenommen', 'one mark': 'ein Treffer', 'two marks': 'zwei Treffer', closed: 'geschlossen',
  // Spoken scores
  'Announce scores': 'Punkte ansagen', 'Announcements on': 'Ansage an', Bust: 'Überworfen', 'No score': 'Keine Punkte', 'No hit': 'Kein Treffer', 'Throw again': 'Noch einmal werfen',
  '1 hit': 'Ein Treffer', '{n} hits': '{n} Treffer', '1 point': 'Ein Punkt', '1 life': 'ein Leben', '{n} lives': '{n} Leben', '{n} left': 'noch {n}',
  '{name} is back to 0': '{name} fällt auf 0', '{name} has {n} left': '{name} hat noch {n}', '{name} is out': '{name} ist raus', '{name} is a killer': '{name} ist Killer',
  // Result
  '{name} wins': '{name} gewinnt', '{name} finished': '{name} ist fertig', Rematch: 'Revanche', 'Wrong last dart? Undo it': 'Letzter Dart falsch? Zurücknehmen',
  'Remove a player from this match': 'Spieler aus diesem Spiel entfernen', 'Delete this match': 'Dieses Spiel löschen',
  // Statistics
  'Opponents sent to 0': 'Gegner auf 0 gesetzt', 'Sent back to 0': 'Selbst auf 0 gesetzt', 'Points per leg': 'Punkte pro Leg', 'Best score': 'Bester Punktestand', Shanghais: 'Shanghais',
  'Numbers per turn': 'Zahlen pro Aufnahme', 'Lives taken per leg': 'Genommene Leben pro Leg', 'Lives taken': 'Genommene Leben', 'Times halved': 'Halbierungen',
  'numbers per turn': 'Zahlen pro Aufnahme', 'points per leg': 'Punkte pro Leg', 'lives taken per leg': 'genommene Leben pro Leg',
  'Numbers per turn by match': 'Zahlen pro Aufnahme je Spiel', 'Points per leg by match': 'Punkte pro Leg je Spiel', 'Lives taken per leg by match': 'Genommene Leben pro Leg je Spiel',
  'Three-dart average': '3-Dart-Average', 'First nine average': 'First-9-Average', 'Highest turn': 'Höchste Aufnahme', 'Best leg (darts)': 'Bestes Leg (Darts)', 'Highest checkout': 'Höchstes Checkout', 'Checkout rate': 'Checkout-Quote',
  '60 to 99': '60 bis 99', '100 to 139': '100 bis 139', '140 to 179': '140 bis 179', 180: '180', Busts: 'Überworfen', 'Marks per round': 'Treffer pro Aufnahme', 'Best turn (marks)': 'Beste Aufnahme (Treffer)', 'Turns with 5+ marks': 'Aufnahmen ab 5 Treffern',
  'Legs won': 'Legs gewonnen', 'Matches won': 'Spiele gewonnen', 'Matches played': 'Spiele', 'Best winning run': 'Beste Siegesserie', 'Darts thrown': 'Geworfene Darts', '{a} of {b}': '{a} von {b}',
  'All time': 'Gesamt', 'Last 30 days': 'Letzte 30 Tage', 'Last 10 matches': 'Letzte 10 Spiele', '1 finished match': '1 beendetes Spiel', '{n} finished matches': '{n} beendete Spiele', 'Compare players': 'Spieler vergleichen',
  'marks per round': 'Treffer pro Aufnahme', 'three-dart average': '3-Dart-Average', 'matches won': 'Spiele gewonnen',
  'Statistics were deleted on {day}. New ones appear after the next finished match.': 'Die Statistik wurde am {day} gelöscht. Nach dem nächsten beendeten Spiel beginnt eine neue.',
  'No finished matches yet. Statistics appear after the first one.': 'Noch keine beendeten Spiele. Die Statistik erscheint nach dem ersten.', 'No finished matches yet.': 'Noch keine beendeten Spiele.', 'No {game} matches in this period.': 'Keine {game}-Spiele in diesem Zeitraum.',
  Form: 'Form', W: 'S', L: 'N', '{n} wins in a row now. ': 'Aktuell {n} Siege in Folge. ', 'Best run: {n} wins in a row.': 'Beste Serie: {n} Siege in Folge.', 'No winning run yet.': 'Noch keine Siegesserie.', 'Latest match on the right.': 'Das neueste Spiel steht rechts.',
  'Marks per round by match': 'Treffer pro Aufnahme je Spiel', 'Average by match': 'Average je Spiel', 'Line chart by match. The same values are in the match list below.': 'Liniendiagramm je Spiel. Dieselben Werte stehen unten in der Spieleliste.',
  'on {day}, against {names}': 'am {day}, gegen {names}', 'on {day}, solo practice': 'am {day}, Training allein',
  'In numbers': 'In Zahlen', Doubles: 'Doubles', 'How often a dart at each finishing double won the leg.': 'Wie oft ein Dart auf das jeweilige Double das Leg gewonnen hat.', 'Where the darts land': 'Wo die Darts landen',
  'Tap the board for the count. Stronger colour means more darts.': 'Tippe auf die Scheibe, um die Anzahl zu sehen. Kräftigere Farbe heißt mehr Darts.', Trebles: 'Triples', Misses: 'Daneben',
  'Dartboard shaded by where the darts landed': 'Dartscheibe, eingefärbt nach den Treffern', '{seg}: 1 dart': '{seg}: 1 Dart', '{seg}: {n} darts': '{seg}: {n} Darts',
  'Against each player': 'Gegen die anderen', Matches: 'Spiele', Won: 'Siege', 'Lost to them': 'Niederlagen', 'Only finished matches count. Solo practice counts for averages, not for wins.': 'Es zählen nur beendete Spiele. Training allein zählt für den Average, aber nicht für Siege.',
  'Side by side': 'Direkter Vergleich', 'The best value in a row is marked with ★.': 'Der beste Wert jeder Zeile ist mit ★ markiert.', 'Only finished matches count.': 'Es zählen nur beendete Spiele.',
  // Players and backup
  Rename: 'Umbenennen', 'Remove player': 'Spieler entfernen', 'Delete statistics': 'Statistik löschen', Backup: 'Sicherung',
  "Everything is kept on this device only. Clearing the browser's data deletes it, so save a backup now and then. You can also use the file to move your statistics to another device.": 'Alles wird nur auf diesem Gerät gespeichert. Wenn du die Browserdaten löschst, ist es weg. Speichere deshalb ab und zu eine Sicherung. Mit der Datei kannst du deine Statistik auch auf ein anderes Gerät übertragen.',
  'Save a backup': 'Sicherung speichern', 'Restore from a backup': 'Sicherung laden', 'The file was not saved': 'Die Datei wurde nicht gespeichert', 'You can copy this text instead and save it as a .json file.': 'Du kannst stattdessen diesen Text kopieren und als .json-Datei speichern.', 'Backup text': 'Text der Sicherung',
  'Backup restored': 'Sicherung geladen', '1 match added. What was already here is unchanged.': '1 Spiel hinzugefügt. Was schon da war, bleibt unverändert.', '{n} matches added. What was already here is unchanged.': '{n} Spiele hinzugefügt. Was schon da war, bleibt unverändert.', 'Nothing was restored': 'Es wurde nichts geladen',
  'This file is too large to be a backup.': 'Diese Datei ist zu groß für eine Sicherung.', 'This is not a dart scoring backup.': 'Das ist keine Sicherung dieser App.', 'There is not enough space to save the backup here.': 'Hier ist nicht genug Speicherplatz für die Sicherung.',
  'The backup has a damaged player.': 'In der Sicherung ist ein Spieler beschädigt.', 'The backup has a damaged match.': 'In der Sicherung ist ein Spiel beschädigt.',
  // Changing a match
  'Players in this match': 'Spieler in diesem Spiel', 'To drop this match, go back and choose Discard.': 'Um dieses Spiel zu verwerfen, geh zurück und wähle „Verwerfen“.',
  'Their darts in this match are deleted, and this cannot be undone.': 'Die Darts dieses Spielers in diesem Spiel werden gelöscht. Das lässt sich nicht rückgängig machen.', 'They have not thrown yet, so nothing else changes.': 'Es gibt noch keine Würfe dieses Spielers, sonst ändert sich also nichts.',
  'The leg they won is dropped.': 'Das gewonnene Leg entfällt.', 'The legs they won are dropped.': 'Die gewonnenen Legs entfallen.', 'A leg that was only won because of them is dropped too.': 'Ein Leg, das nur durch diesen Spieler so gewonnen wurde, entfällt ebenfalls.', 'The scores are worked out again without them, so they can change.': 'Der Spielstand wird ohne diesen Spieler neu berechnet und kann sich ändern.',
  'Cricket points that only counted because of them are taken off.': 'Cricket-Punkte, die nur wegen dieses Spielers zählten, werden abgezogen.', '{name} then wins the match.': '{name} gewinnt dann das Spiel.', 'Only one player is left, so the match becomes solo practice.': 'Es bleibt nur ein Spieler übrig, das Spiel wird also zum Training allein.',
  'Remove {name} from this match?': '{name} aus diesem Spiel entfernen?', '{name} stays in your player list.': '{name} bleibt in der Spielerliste.', 'Remove from match': 'Aus dem Spiel entfernen',
  'Delete this match?': 'Dieses Spiel löschen?', 'Discard this match?': 'Dieses Spiel verwerfen?', "It will be gone for good, and it will not count in anyone's statistics.": 'Es ist dann endgültig weg und zählt in keiner Statistik.', 'Delete match': 'Spiel löschen', 'Keep it': 'Behalten',
  // Changing a player
  'Rename player': 'Spieler umbenennen', 'New name': 'Neuer Name', 'Save name': 'Namen speichern', 'That name is already used, now or by a removed player.': 'Dieser Name ist schon vergeben, vielleicht an einen entfernten Spieler.', 'Type a name first.': 'Gib zuerst einen Namen ein.',
  "Delete {name}'s statistics?": 'Statistik von {name} löschen?', '{name} starts again from zero.': '{name} beginnt wieder bei null.', '{name} starts again from zero: 1 finished match will no longer count for them.': '{name} beginnt wieder bei null: 1 beendetes Spiel zählt dann nicht mehr.', '{name} starts again from zero: {n} finished matches will no longer count for them.': '{name} beginnt wieder bei null: {n} beendete Spiele zählen dann nicht mehr.',
  'Their unfinished match will not count either.': 'Auch das noch nicht beendete Spiel zählt nicht.', 'This cannot be undone. Everyone else keeps their statistics, so matches against {name} stay in their history.': 'Das lässt sich nicht rückgängig machen. Alle anderen behalten ihre Statistik, Spiele gegen {name} bleiben dort also erhalten.', 'Keep them': 'Behalten',
  'Remove {name}?': '{name} entfernen?', 'They leave the player list, but old matches keep their name.': 'Der Spieler verschwindet aus der Liste, der Name bleibt aber in alten Spielen stehen.', 'Unless you also delete their statistics, adding the same name again brings them back.': 'Wenn du die Statistik nicht mitlöschst, ist sie wieder da, sobald du denselben Namen erneut hinzufügst.', 'Also delete their statistics for good': 'Auch die Statistik endgültig löschen',
};

export let lang = 'de';
export const setLang = (x) => { lang = x; };
export const german = (text) => (Object.hasOwn(DE, text) ? DE[text] : undefined);
export const missing = new Set(); // for the tests: texts asked for in German that have no translation

/** The text in the current language, with {placeholders} filled in. */
export function tr(text, values = {}) {
  if (lang === 'de' && german(text) === undefined) missing.add(text);
  return ((lang === 'de' && german(text)) || text).replace(/\{(\w+)\}/g, (_, k) => values[k]);
}
