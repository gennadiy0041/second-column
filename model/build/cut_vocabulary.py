"""Cuts multilingual-e5-small (int8 ONNX of Xenova/multilingual-e5-small) to the word pieces of English and Arabic text.

python -X utf8 -I cut_vocabulary.py <folder with the onnx package> <folder of the original files> <output folder> <kept_ids.json>

Kept: the special pieces; every piece made only of ASCII letters, digits, punctuation, symbols and the letters of the Arabic language;
and, so that a foreign letter is not lost, short pieces (one or two characters) with other Latin letters, Persian and Urdu letters.
No weight is changed. The rows of the embedding matrix are selected, the ids become 0..n-1 in the old order, nothing else.
"""
import sys
sys.path.insert(0, sys.argv[1])
import base64, gzip, hashlib, json, os, unicodedata
import numpy as np
import onnx

src, out = sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
tok = json.load(open(os.path.join(src, 'tokenizer.json'), encoding='utf8'))
V = tok['model']['vocab']
SPACE = '\u2581'
AR = set('ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي' + '\u064B\u064C\u064D\u064E\u064F\u0650\u0651\u0652\u0653\u0654\u0655\u0670\u0640')
AR_MORE = set('پچڤگکیہھےٹڈڑںۀۓٱ')
cat = unicodedata.category


def kind(c):
    if c == SPACE:
        return 'space'
    o = ord(c)
    if c in AR:
        return 'main'
    if cat(c)[0] in 'LM':
        if o < 128 or c in 'ªº':
            return 'main'
        if c in AR_MORE or unicodedata.name(c, '').startswith(('LATIN', 'COMBINING')):
            return 'short'
        return 'no'
    if cat(c)[0] == 'N':  # ASCII, Arabic-Indic and Persian digits, fractions, circled numbers and so on, no digits of other scripts
        return 'main' if o < 0x700 or 0x2000 <= o < 0x3000 else 'no'
    return 'main' if o < 0x700 or 0x2000 <= o < 0x3000 or 0xFB00 <= o <= 0xFFFD else 'no'


def keep(i, piece):
    if i < 4:
        return True
    k = {kind(c) for c in piece}
    if 'no' in k:
        return False
    return 'short' not in k or len(piece.replace(SPACE, '')) <= 2


ids = [i for i, (p, _) in enumerate(V) if i != len(V) - 1 and keep(i, p)]
least = min(s for _, s in V)  # the original penalty of an unknown letter depends on the lowest score of the whole vocabulary
print('pieces', len(V), '->', len(ids))

m = onnx.load(os.path.join(src, 'model_quantized.onnx'))
name = 'embeddings.word_embeddings.weight_quantized'
E = next(i for i in m.graph.initializer if i.name == name)
X = np.frombuffer(E.raw_data, np.uint8).reshape(tuple(E.dims))
Y = X[ids]
E.raw_data = Y.tobytes()
del E.dims[:]
E.dims.extend(Y.shape)
onnx.checker.check_model(m)
raw = m.SerializeToString()


def write(name, data):
    # mtime=0: the same input gives the same file
    z = gzip.compress(data, 9, mtime=0)
    open(os.path.join(out, name), 'wb').write(z)
    print(name, 'plain', len(data), 'gz', len(z), 'sha256', hashlib.sha256(z).hexdigest())


write('e5-small-en-ar.onnx.gz', raw)
norm = tok['normalizer']['normalizers'][0]['precompiled_charsmap']
pieces = [V[i][0] for i in ids]
assert not any('\n' in p for p in pieces)
scores = np.array([V[i][1] for i in ids], np.float64)  # as the original has them: a tie must be decided in the same way
write('tokenizer-en-ar.json.gz', json.dumps({
    'type': 'unigram', 'from': 'intfloat/multilingual-e5-small', 'cls': 0, 'pad': 1, 'sep': 2, 'unk': 3, 'unkScore': least - 10.0,
    'charsmap': norm, 'scores64': base64.b64encode(scores.tobytes()).decode(), 'pieces': '\n'.join(pieces)}, ensure_ascii=False, separators=(',', ':')).encode('utf8'))
json.dump(ids, open(sys.argv[4], 'w'))
