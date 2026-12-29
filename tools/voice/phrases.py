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


# The male caller is a joker. His lines replace the ones above; <laugh> makes the voice laugh.
JOKER = {
    'de': {
        'D25': ['Bullseye! Na also, geht doch!', 'Bullseye! Hast du da etwa hingezielt?', 'Mitten ins Bull! Angeber!'],
        'start': ['So, Leute! Mal sehen, wer sich heute blamiert!', 'Auf geht’s! Und bitte nur auf die Scheibe werfen, ja?', 'Na dann, los! <laugh> Ich bin schon gespannt.'],
        'zero': ['Null Punkte! <laugh> Stark.', 'Und das macht zusammen: gar nichts!', 'Null. Das kann ich auch.'],
        'nohit': ['Kein Treffer! Aber nett, dass du mitmachst.', 'Tja, kein Treffer!', 'Nichts dabei! <laugh> Schade.'],
        'again': ['Noch einmal, bitte!', 'Nö, das gilt nicht. Noch mal!'], 'yours': ['Das ist deine Zahl. Kein Umtausch!', 'Deine Zahl! Merk sie dir gut.'],
        'halved': ['Zack, halbiert! <laugh> Tut mir ja fast leid.', 'Halbiert! Autsch, das tut weh.'], 'reset': ['Und tschüss! Zurück auf null!', 'Zurück auf null! <laugh> Wie gemein!'],
        'killer': ['Oh oh! Jetzt haben wir einen Killer!', 'Achtung, Killer! Zieht euch warm an!'], 'out': ['Raus! Du holst jetzt die Getränke.', 'Und raus bist du! <laugh> Tschüss!'],
        'lives1': ['Nur noch ein Leben! Jetzt wird es eng, mein Freund.', 'Nur noch ein Leben! Ich würde ja schwitzen.'], 'lives2': ['Autsch! Noch zwei Leben.', 'Noch zwei Leben. Das war erst der Anfang!'],
        'shanghai': ['Shanghai! Ja, ist denn das zu fassen!'],
        'leg': ['Leg gewonnen! Jetzt bloß nicht eingebildet werden!', 'Das Leg ist weg! <laugh> Die anderen schauen ganz schön blöd.', 'Leg gewonnen! Glück gehört auch dazu.'],
        'match': ['Gewonnen! Haha! Und die Verlierer zahlen!', 'Das war’s! Gewonnen! Das hätte ich ja nie gedacht!', 'Sieg! Und jetzt bitte alle anderen: ganz doll weinen!'],
        'bust': ['Überworfen! <laugh> Zu gierig!', 'Überworfen! Kopfrechnen war nicht so dein Fach, oder?', 'Tja, überworfen! Weniger ist manchmal mehr.', 'Überworfen! Oh, das ist jetzt bitter.', 'Zu viel! Überworfen! So ein Pech aber auch.'],
        'n1': ['Eins.', 'Eins! Wow. Eine ganze Eins.', 'Eins. <laugh> Na ja.'], 'n2': ['Zwei.', 'Zwei! Immerhin mehr als eins.'], 'n3': ['Drei.', 'Drei. Na, das wird ja was.'],
        'n5': ['Fünf.', 'Fünf. Die Zwanzig ist nebenan!'], 'n26': ['Sechsundzwanzig! Der Klassiker!', 'Sechsundzwanzig. <laugh> Wie immer.'],
        'n100': ['Einhundert! Hey, wer hat dich denn trainiert?', 'Einhundert! Nicht schlecht!'], 'n140': ['Einhundertvierzig! Jetzt wird es mir unheimlich!', 'Einhundertvierzig! Angeber!'],
        'n180': ['Einhundertachtzig! Ich glaub, ich spinne!', 'Einhundertachtzig! Wahnsinn! Das glaubt dir morgen keiner!'],
        'miss': [
            'Daneben! <laugh> Hast du gerade geblinzelt?', 'Oh Mann! Die Scheibe ist da vorne!', 'Haha! Daneben! Das war ja gar nichts!', 'Daneben! Meine Oma trifft besser. Und die ist neunzig!',
            'Äh, du weißt schon, wo du hinwerfen sollst, oder?', 'Daneben! <laugh> Die arme Wand!', 'Daneben! Komm, wir sagen einfach, das war der Wind.', 'Ach du meine Güte! Was war das denn?',
            'Daneben! Soll ich die Scheibe näher ranstellen?', 'Na super! Noch ein Loch in der Wand.', 'Daneben! <laugh> Entschuldigung, ich lach ja gar nicht.', 'Daneben! Hast du deine Brille im Auto gelassen?',
            'Ups! Lebt der Nachbar noch?', 'Daneben! Trink mal einen Schluck, dann geht es besser.', 'Also, treffen ist wirklich nicht deins, oder?', 'Daneben! Aber hey, die Frisur sitzt!',
            'Oh je, oh je! Das sage ich keinem weiter.', 'Daneben! War das Absicht? Sag bitte ja!', 'Haha! Der ging ja fast ins Nebenzimmer!', 'Daneben! Keine Sorge, schlimmer wird es nicht. Hoffe ich.'],
        'allmiss': ['Dreimal daneben! <laugh> Das muss man erst mal schaffen!', 'Drei Darts, null Treffer! Kann ich ein Autogramm haben?', 'Alle drei daneben! Vielleicht ist Kegeln eher was für dich.',
                    'Dreimal daneben! Die nächste Runde geht auf dich, mein Freund!', 'Haha! Dreimal daneben! Die Scheibe hat gar nichts gemerkt!'],
    },
    'en': {
        'D25': ['Bullseye! See, you can do it!', 'Bullseye! Were you actually aiming for that?', 'Right in the bull! Show-off!'],
        'start': ['Right then! Let’s see who embarrasses themselves today!', 'Here we go! And please, only throw at the board, okay?', 'Alright, off we go! <laugh> This should be good.'],
        'zero': ['No score! <laugh> Impressive.', 'And that makes a grand total of nothing!', 'Zero. Even I can do that.'],
        'nohit': ['No hits! But it’s nice that you came.', 'Well, no hits!', 'Nothing there! <laugh> What a shame.'],
        'again': ['One more time, please!', 'Nope, that doesn’t count. Again!'], 'yours': ['That’s your number. No refunds!', 'Your number! Don’t forget it.'],
        'halved': ['Bam, cut in half! <laugh> I almost feel sorry for you.', 'Cut in half! Ouch, that hurts.'], 'reset': ['And goodbye! Back to zero!', 'Back to zero! <laugh> That’s so mean!'],
        'killer': ['Uh oh! Now we’ve got a killer!', 'Watch out, a killer! Everybody run!'], 'out': ['You’re out! You can get the drinks now.', 'And you are out! <laugh> Bye bye!'],
        'lives1': ['Only one life left! Getting a bit tight, my friend.', 'Only one life left! I would be sweating.'], 'lives2': ['Ouch! Two lives left.', 'Two lives left. And that was just the start!'],
        'shanghai': ['Shanghai! Well, would you believe it!'],
        'leg': ['You win the leg! Now don’t get cocky!', 'That’s the leg! <laugh> You should see their faces.', 'You win the leg! A bit of luck never hurts.'],
        'match': ['You win! <laugh> And the losers are paying!', 'That’s it! You win! I never saw that coming!', 'Victory! And now, everybody else: please start crying!'],
        'bust': ['Bust! <laugh> Too greedy!', 'Bust! Maths wasn’t your best subject, was it?', 'Well, that’s a bust! Less is more, you know.', 'Bust! Oh, that’s got to hurt.', 'Too many! Bust! What a pity.'],
        'n1': ['One.', 'One! Wow. A whole one.', 'One. <laugh> Oh well.'], 'n2': ['Two.', 'Two! Well, it beats one.'], 'n3': ['Three.', 'Three. This is going well.'],
        'n5': ['Five.', 'Five. The twenty is next door!'], 'n26': ['Twenty-six! The classic!', 'Twenty-six. <laugh> As usual.'],
        'n100': ['One hundred! Hey, who’s been training you?', 'One hundred! Not bad at all!'], 'n140': ['One hundred and forty! Now you’re scaring me!', 'One hundred and forty! Show-off!'],
        'n180': ['One hundred and eighty! I can’t believe it!', 'One hundred and eighty! Amazing! Nobody will believe you tomorrow!'],
        'miss': [
            'Missed! <laugh> Did you just blink?', 'Oh man! The board is over there!', 'Haha! Missed! That was terrible!', 'Missed! My grandma throws better. And she’s ninety!',
            'Um, you do know where to throw it, right?', 'Missed! <laugh> That poor wall!', 'Missed! Let’s just say it was the wind.', 'Oh my goodness! What was that?',
            'Missed! Shall I move the board closer?', 'Oh, great! Another hole in the wall.', 'Missed! <laugh> Sorry, I’m not laughing. Honestly.', 'Missed! Did you leave your glasses in the car?',
            'Oops! Is the neighbour still alive?', 'Missed! Have a drink, it might help.', 'So, aiming isn’t really your thing, is it?', 'Missed! But hey, your hair looks great!',
            'Oh dear, oh dear! I won’t tell anyone.', 'Missed! Was that on purpose? Please say yes!', 'Haha! That one nearly landed next door!', 'Missed! Don’t worry, it can’t get any worse. I hope.'],
        'allmiss': ['Three misses! <laugh> That takes real talent!', 'Three darts, no hits! Can I have your autograph?', 'All three missed! Maybe bowling is more your thing.',
                    'Three misses! The next round is on you, my friend!', 'Haha! Three misses! The board didn’t feel a thing!'],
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
    for k, v in LINES[lang].items():
        if isinstance(v, str):
            out[k] = v
        else:
            out.update({f'{k}#{i}': x for i, x in enumerate(v, 1)})
    if caller == 'm':
        for k, lines in JOKER[lang].items():
            for old in [x for x in out if x == k or x.startswith(k + '#')]:
                del out[old]
            out.update({f'{k}#{i}': x for i, x in enumerate(lines, 1)})
    return out
