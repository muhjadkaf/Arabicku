import 'package:flutter/material.dart';
import 'sticker.dart';

// Ukuran dasar Tab 1 Revisi 4: tinggi kartu 100 (px Figma).
const double kCardHeight = 100;

const Map<String, Color> kBg = {
  'coklat': Color(0xFFB57810),
  'ungu': Color(0xFFE1BEE7),
  'abu': Color(0xFF9E9E9E),
  'putih': Color(0xFFFFFFFF),
};

const Map<String, Color> kFont = {
  'hitam': Color(0xFF000000),
  'hijau': Color(0xFF03FF13),
  'kuning': Color(0xFFFFE600),
  'merah': Color(0xFFFF0606),
};

const Map<String, Color> kPill = {
  'kuning': Color(0xFFFFF450),
  'hijau': Color(0xFF4FFF59),
  'merah': Color(0xFFFF5252),
  'putih': Color(0xFFFFFFFF),
  'coklat': Color(0xFFB57810),
};

Color bgColor(String bg) => kBg[bg] ?? const Color(0xFFB57810);
Color fontColor(String? c) => kFont[c] ?? const Color(0xFF000000);
Color pillColor(String? f) => kPill[f] ?? const Color(0xFFFFFFFF);

class StickerCard extends StatelessWidget {
  final Sticker sticker;

  /// Ukuran tampil di layar (lebar kartu mengikuti isi).
  final double height;

  /// Lapisan yang boleh tampil: terjemahan Indonesia, Inggris, dan teks Arab.
  final bool showInd;
  final bool showEng;
  final bool showAr;

  const StickerCard(
    this.sticker, {
    super.key,
    this.height = 150,
    this.showInd = true,
    this.showEng = true,
    this.showAr = true,
  });

  double get _s => height / kCardHeight;

  @override
  Widget build(BuildContext context) {
    final s = sticker;
    if (s.isAyatNumber) return _numberCard();
    return _wordCard();
  }

  Widget _numberCard() {
    final digit = !showAr
        ? ''
        : (sticker.ar.isNotEmpty ? sticker.ar.first.text : '؟');
    return Container(
      width: height,
      height: height,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: bgColor(sticker.bg),
        border: Border.all(color: Colors.white, width: 0.5 * _s),
      ),
      alignment: Alignment.center,
      child: Text(
        digit,
        style: TextStyle(
          fontSize: 40 * _s,
          fontWeight: FontWeight.bold,
          color: Colors.black,
        ),
      ),
    );
  }

  BorderRadius _radius() {
    switch (sticker.shape) {
      case 'oval':
        return BorderRadius.circular(kCardHeight / 2 * _s);
      case 'daun':
        return BorderRadius.only(
          bottomLeft: Radius.circular(28 * _s),
          bottomRight: Radius.circular(28 * _s),
        );
      case 'lingkaran':
        return BorderRadius.circular(kCardHeight / 2 * _s);
      case 'kotak':
      default:
        return BorderRadius.zero;
    }
  }

  Widget _wordCard() {
    final s = sticker;
    final card = Container(
      height: height,
      decoration: BoxDecoration(
        color: bgColor(s.bg),
        borderRadius: _radius(),
        border: s.border == 'putih'
            ? Border.all(color: Colors.white, width: 0.5 * _s)
            : null,
      ),
      padding: EdgeInsets.symmetric(horizontal: 10 * _s, vertical: 6 * _s),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (showInd && s.ind.isNotEmpty)
            Text(
              s.ind,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 10.5 * _s, color: Colors.black),
            ),
          if (showAr)
            Expanded(
              child: Center(
                child: Row(
                  textDirection: TextDirection.rtl,
                  mainAxisAlignment: MainAxisAlignment.center,
                  mainAxisSize: MainAxisSize.min,
                  children: [for (final t in s.ar) _tokenWidget(t)],
                ),
              ),
            ),
          if (showEng && s.eng.isNotEmpty)
            Text(
              s.eng,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 8 * _s, color: Colors.black),
            ),
        ],
      ),
    );

    if (s.circle == null) return card;

    final isKuning = s.circle == 'kuning';
    final markerColor = isKuning ? kPill['kuning']! : pillColor(s.circle);
    return Stack(
      clipBehavior: Clip.none,
      children: [
        card,
        Positioned(
          left: isKuning ? 4 * _s : null,
          right: isKuning ? null : 4 * _s,
          bottom: isKuning ? 4 * _s : null,
          top: isKuning ? null : 4 * _s,
          child: Container(
            width: 13 * _s,
            height: 13 * _s,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: markerColor,
              border: Border.all(color: Colors.black26, width: 0.5),
            ),
          ),
        ),
      ],
    );
  }

  Widget _tokenWidget(StickerToken t) {
    final s = _s;
    if (t.type == 'text') {
      return Text(
        t.text,
        textDirection: TextDirection.rtl,
        style: TextStyle(
          fontSize: 32 * s,
          height: 1.1,
          color: fontColor(t.color),
        ),
      );
    }
    // pill
    final isCoklat = t.fill == 'coklat';
    return Container(
      margin: EdgeInsets.symmetric(horizontal: 1 * s),
      padding: EdgeInsets.symmetric(horizontal: 6 * s, vertical: 1 * s),
      decoration: BoxDecoration(
        color: pillColor(t.fill),
        borderRadius: BorderRadius.circular(999),
        border: t.border == 'putih'
            ? Border.all(color: Colors.white, width: 0.5 * s)
            : null,
      ),
      child: Text(
        t.text,
        textDirection: TextDirection.rtl,
        style: TextStyle(
          fontSize: 30 * s,
          height: 1.1,
          fontWeight: isCoklat ? FontWeight.w600 : FontWeight.w500,
          color: isCoklat ? fontColor(t.color) : Colors.black,
        ),
      ),
    );
  }
}
