"""Everything the caller can say. A key with # has variants, and the app picks one at random."""

DE1 = 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn'.split()
DE10 = '_ _ zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig'.split()
EN1 = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
EN10 = '_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()


def de(n):
    if n >= 100:
        return 'einhundert' + (de(n - 100) if n > 100 else '')
    if n < 20:
        return DE1[n]
    t, o = divmod(n, 10)
    return (('ein' if o == 1 else DE1[o]) + 'und' if o else '') + DE10[t]


def en(n):
    if n >= 100:
        return 'one hundred' + (' and ' + en(n - 100) if n > 100 else '')
    if n < 20:
        return EN1[n]
    t, o = divmod(n, 10)
    return EN10[t] + ('-' + EN1[o] if o else '')


LINES = {
    'de': {
        'D25': 'Bullseye!', 'start': 'Los geht’s! Viel Spaß!', 'zero': 'Keine Punkte.', 'nohit': 'Kein Treffer.', 'again': 'Noch einmal werfen!',
        'yours': 'Das ist deine Zahl.', 'halved': 'Halbiert!', 'reset': 'Zurück auf null!', 'killer': 'Achtung, ein Killer!', 'out': 'Ausgeschieden!',
        'lives1': 'Nur noch ein Leben!', 'lives2': 'Noch zwei Leben.', 'aim25': 'Jetzt das Bull!', 'shanghai': 'Shanghai! Wahnsinn!',
        'leg': ['Das Leg ist gewonnen!', 'Leg gewonnen! Stark gespielt!'], 'match': ['Gewonnen! Herzlichen Glückwunsch!', 'Das war’s! Das Spiel ist gewonnen!'],
        'bust': ['Überworfen!', 'Überworfen! Zu viel des Guten.', 'Überworfen! Da war jemand gierig.', 'Überworfen! Rechnen ist auch ein Sport.'],
        'miss': [
            'Daneben! Die Wand sagt danke.', 'Daneben! Das war bestimmt der Wind.', 'Oh je! Wer hat die Scheibe verschoben?', 'Knapp daneben ist auch vorbei.',
            'Daneben! Hast du gerade geblinzelt?', 'Daneben! Zum Glück stand da keiner.', 'Autsch! Die arme Wand.', 'Daneben! Aber schön geworfen.',
            'Null Punkte, aber tolle Haltung.', 'Daneben! Brille vergessen?', 'Kleiner Tipp: Die Scheibe ist das runde Ding.', 'Daneben! Meine Oma lacht gerade.',
            'Oha! Der Pfeil wollte woanders hin.', 'Daneben! Das üben wir noch mal.', 'Daneben! Das nennt man moderne Kunst.', 'Hoppla! War das Absicht?',
            'Daneben! Mit offenen Augen geht es leichter.', 'Daneben! Der Pfeil hatte keine Lust.', 'Daneben! Noch ein Loch in der Wand.', 'Daneben! Das bleibt unter uns.'],
        'allmiss': ['Dreimal daneben! Das muss man erst mal schaffen.', 'Drei Pfeile, null Punkte. Die Scheibe ist unverletzt.', 'Dreimal daneben! Die nächste Runde geht auf dich.',
                    'Alle drei daneben! Vielleicht lieber kegeln?', 'Dreimal daneben! Die Wand hat gewonnen.'],
    },
    'en': {
        'D25': 'Bullseye!', 'start': 'Game on! Have fun!', 'zero': 'No score.', 'nohit': 'No hits.', 'again': 'Throw again!',
        'yours': 'That is your number.', 'halved': 'Cut in half!', 'reset': 'Back to zero!', 'killer': 'Watch out, a killer!', 'out': 'You are out!',
        'lives1': 'Only one life left!', 'lives2': 'Two lives left.', 'aim25': 'Now the bull!', 'shanghai': 'Shanghai! Amazing!',
        'leg': ['Game shot! That is the leg!', 'That wins the leg! Well played!'], 'match': ['Game shot, and the match! Congratulations!', 'That is it! You win the match!'],
        'bust': ['Bust!', 'Bust! Too much of a good thing.', 'Bust! Somebody got greedy.', 'Bust! Maths is a sport too.'],
        'miss': [
            'Missed! The wall says thank you.', 'Missed! That must have been the wind.', 'Oh dear! Who moved the board?', 'So close, and yet so far.',
            'Missed! Did you just blink?', 'Missed! Good thing nobody was standing there.', 'Ouch! That poor wall.', 'Missed! But a lovely throw.',
            'No points, but great style.', 'Missed! Forgot your glasses?', 'Small tip: the board is the round thing.', 'Missed! My grandma is laughing.',
            'Oops! That dart had other plans.', 'Missed! Let us practise that one.', 'Missed! We call that modern art.', 'Whoops! Was that on purpose?',
            'Missed! It is easier with your eyes open.', 'Missed! That dart was not in the mood.', 'Missed! One more hole in the wall.', 'Missed! We will keep that between us.'],
        'allmiss': ['Three misses! That takes real talent.', 'Three darts, no points. The board is unharmed.', 'Three misses! The next round is on you.',
                    'All three missed! Maybe try bowling?', 'Three misses! The wall wins.'],
    },
}


# The funny caller has cheekier lines of his own; the rest is shared.
FUNNY = {
    'de': {
        'start': 'Achtung, Achtung! Köpfe einziehen, es geht los!', 'zero': 'Null! Wie mein Kontostand.', 'nohit': 'Nichts getroffen. Aber charmant!', 'halved': 'Halbiert! Das tut weh.',
        'reset': 'Zurück auf null! Tschüss, Punkte!', 'killer': 'Oh oh! Ein Killer ist unter uns!', 'out': 'Raus! Du darfst jetzt Getränke holen.', 'shanghai': 'Shanghai! Ich flippe aus!',
        'leg': ['Das Leg ist im Sack!', 'Leg gewonnen! Angeber!'], 'match': ['Gewonnen! Und wer gibt jetzt einen aus?', 'Sieg! Ich rufe sofort die Zeitung an!'],
        'bust': ['Überworfen! Gierig, gierig!', 'Überworfen! Zu viel ist zu viel.', 'Hoppla, überworfen! Taschenrechner gefällig?', 'Überworfen! Das war ein Dart zu viel Ehrgeiz.'],
        'miss': [
            'Daneben! Ruf schon mal den Maler an.', 'Daneben! Der Hund ist in Deckung gegangen.', 'Huch! Lebt der Nachbar noch?', 'Daneben! Das Scheunentor hätte gelacht.',
            'Daneben! Wirfst du immer mit geschlossenen Augen?', 'Bravo! Mitten in die Tapete!', 'Daneben! Meine Oma trifft besser. Rückwärts.', 'Oje! Die Wand möchte einen Anwalt.',
            'Daneben! Die Scheibe hat sich weggeduckt.', 'Daneben! Trink einen Schluck und versuch es noch mal.', 'Das war kein Wurf, das war ein Hilferuf.', 'Daneben! Hat jemand ein Pflaster für die Wand?',
            'Daneben! Der Pfeil sucht jetzt ein neues Zuhause.', 'Uiuiui! Das war ja fast im Nebenzimmer.', 'Daneben! Aber die Frisur sitzt.', 'Daneben! Soll ich die Scheibe größer machen?',
            'Daneben! Zum Glück ist das kein Beruf.', 'Daneben! Ich habe nichts gesehen. Ehrlich!', 'Daneben! Die Schwerkraft ist schuld.', 'Daneben! Das Loch war vorher schon da, oder?'],
        'allmiss': ['Dreimal daneben! Ich brauche einen Stuhl.', 'Drei Pfeile, drei neue Löcher. Die Wand kündigt!', 'Dreimal daneben! Die Scheibe hat sich gelangweilt.',
                    'Alle drei daneben! Das ist auch ein Talent.', 'Dreimal daneben! Eine Runde Mitleid für alle!'],
    },
    'en': {
        'start': 'Attention, attention! Heads down, here we go!', 'zero': 'Zero! Just like my bank account.', 'nohit': 'Nothing hit. But very charming!', 'halved': 'Cut in half! That hurts.',
        'reset': 'Back to zero! Bye bye, points!', 'killer': 'Uh oh! There is a killer among us!', 'out': 'You are out! Time to fetch the drinks.', 'shanghai': 'Shanghai! I am losing my mind!',
        'leg': ['That leg is in the bag!', 'You win the leg! Show-off!'], 'match': ['You win! So, who is buying the drinks?', 'Victory! I am calling the newspaper!'],
        'bust': ['Bust! Greedy, greedy!', 'Bust! Too much is too much.', 'Whoops, bust! Need a calculator?', 'Bust! A little too much ambition there.'],
        'miss': [
            'Missed! Better call the painter.', 'Missed! The dog is hiding now.', 'Oops! Is the neighbour still alive?', 'Missed! You could not hit a barn door.',
            'Missed! Do you always throw with your eyes closed?', 'Bravo! Right in the wallpaper!', 'Missed! My grandma throws better. Backwards.', 'Oh dear! The wall wants a lawyer.',
            'Missed! The board ducked.', 'Missed! Have a sip and try again.', 'That was not a throw, that was a cry for help.', 'Missed! Has anyone got a plaster for the wall?',
            'Missed! That dart is looking for a new home.', 'Wow! That was nearly in the next room.', 'Missed! But your hair looks great.', 'Missed! Shall I make the board bigger?',
            'Missed! Good thing this is not your job.', 'Missed! I saw nothing. Honestly!', 'Missed! I blame gravity.', 'Missed! That hole was there before, right?'],
        'allmiss': ['Three misses! I need to sit down.', 'Three darts, three new holes. The wall quits!', 'Three misses! The board got bored.',
                    'All three missed! That is a talent too.', 'Three misses! A round of pity for everyone!'],
    },
}


def phrases(lang, caller='f'):
    num = {'de': de, 'en': en}[lang]
    cap = lambda s: s[0].upper() + s[1:]
    dbl, trb = {'de': ('Doppel', 'Triple'), 'en': ('Double', 'Treble')}[lang]
    out = {}
    for n in range(1, 181):  # turn totals; the single darts use these too
        out[f'n{n}'] = cap(num(n)) + ('!' if n >= 100 else '.')
        out[f'left{n}'] = f'Noch {num(n)}.' if lang == 'de' else f'{cap(num(n))} left.'
    out['left1'] = 'Noch eins.' if lang == 'de' else 'One left.'
    for n in range(1, 21):
        out[f'D{n}'] = f'{dbl} {num(n)}!'
        out[f'T{n}'] = f'{trb} {num(n)}!'
        out[f'aim{n}'] = f'Jetzt die {num(n)}.' if lang == 'de' else f'Now the {num(n)}.'
    for k, v in {**LINES[lang], **(FUNNY[lang] if caller == 'm' else {})}.items():
        if isinstance(v, str):
            out[k] = v
        else:
            out.update({f'{k}#{i}': x for i, x in enumerate(v, 1)})
    return out
