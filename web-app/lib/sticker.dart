import 'dart:convert';
import 'package:flutter/services.dart';

class StickerToken {
  final String text;
  final String type; // text | pill
  final String? fill; // kuning | hijau | merah | putih | coklat
  final String? color; // hitam | hijau | kuning | merah
  final String? border; // putih

  const StickerToken({
    required this.text,
    required this.type,
    this.fill,
    this.color,
    this.border,
  });

  factory StickerToken.fromJson(Map<String, dynamic> j) => StickerToken(
        text: j['text'] as String? ?? '',
        type: j['type'] as String? ?? 'text',
        fill: j['fill'] as String?,
        color: j['color'] as String?,
        border: j['border'] as String?,
      );
}

class Sticker {
  final String id;
  final String jenis; // kata | nomor-ayat
  final int? surah;
  final int? ayat;
  final int? kata;
  final String bg; // coklat | ungu | abu | putih
  final String shape; // kotak | oval | daun | lingkaran
  final String? border; // putih (kartu nomor ayat)
  final String? circle; // kuning | hijau | merah (cara kartu memengaruhi)
  final String ind;
  final String eng;
  final String? irab;
  final Object? amil;
  final List<StickerToken> ar;

  const Sticker({
    required this.id,
    required this.jenis,
    required this.surah,
    required this.ayat,
    required this.kata,
    required this.bg,
    required this.shape,
    required this.border,
    required this.circle,
    required this.ind,
    required this.eng,
    required this.irab,
    required this.amil,
    required this.ar,
  });

  bool get isAyatNumber => jenis == 'nomor-ayat';

  factory Sticker.fromJson(Map<String, dynamic> j) => Sticker(
        id: j['id'] as String? ?? '',
        jenis: j['jenis'] as String? ?? 'kata',
        surah: (j['surah'] as num?)?.toInt(),
        ayat: (j['ayat'] as num?)?.toInt(),
        kata: (j['kata'] as num?)?.toInt(),
        bg: j['bg'] as String? ?? 'coklat',
        shape: j['shape'] as String? ?? 'kotak',
        border: j['border'] as String?,
        circle: j['circle'] as String?,
        ind: (j['ind'] is String) ? j['ind'] as String : '',
        eng: (j['eng'] is String) ? j['eng'] as String : '',
        irab: j['irab'] as String?,
        amil: j['amil'],
        ar: (j['ar'] as List<dynamic>? ?? const [])
            .map((e) => StickerToken.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

Future<List<Sticker>> loadStickers(String assetPath) async {
  final raw = await rootBundle.loadString(assetPath);
  final decoded = jsonDecode(raw) as Map<String, dynamic>;
  final list = decoded['stickers'] as List<dynamic>? ?? const [];
  return list.map((e) => Sticker.fromJson(e as Map<String, dynamic>)).toList();
}
