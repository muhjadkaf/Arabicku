import 'package:flutter/material.dart';

import 'export_stub.dart' if (dart.library.html) 'export_web.dart';
import 'sticker.dart';
import 'sticker_card.dart';

void main() => runApp(const RumahLamApp());

enum LapisanBahasa { indonesia, inggris, arab }

extension LapisanBahasaLabel on LapisanBahasa {
  String get label => switch (this) {
        LapisanBahasa.indonesia => 'ID',
        LapisanBahasa.inggris => 'EN',
        LapisanBahasa.arab => 'ع',
      };

  String get nama => switch (this) {
        LapisanBahasa.indonesia => 'Indonesia',
        LapisanBahasa.inggris => 'English',
        LapisanBahasa.arab => 'Arab',
      };
}

class RumahLamApp extends StatelessWidget {
  const RumahLamApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Rumah Lam — Penganalisis Stiker',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFFB57810)),
        useMaterial3: true,
      ),
      home: const StickerPreviewPage(),
    );
  }
}

class StickerPreviewPage extends StatefulWidget {
  const StickerPreviewPage({super.key});

  @override
  State<StickerPreviewPage> createState() => _StickerPreviewPageState();
}

class _StickerPreviewPageState extends State<StickerPreviewPage> {
  late final Future<List<Sticker>> _future = loadStickers('assets/S001.json');
  int _ayat = 1;
  final Map<String, GlobalKey> _keys = {};
  final Set<LapisanBahasa> _bahasaAktif = {
    LapisanBahasa.indonesia,
    LapisanBahasa.inggris,
    LapisanBahasa.arab,
  };

  bool get _tampilInd => _bahasaAktif.contains(LapisanBahasa.indonesia);
  bool get _tampilEng => _bahasaAktif.contains(LapisanBahasa.inggris);
  bool get _tampilAr => _bahasaAktif.contains(LapisanBahasa.arab);

  GlobalKey _keyFor(String id) => _keys.putIfAbsent(id, () => GlobalKey());

  Widget _languageBar() {
    return SizedBox(
      height: 48,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 8),
        children: [
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 4),
            child: Align(
              alignment: Alignment.center,
              child: Text('Bahasa:', style: TextStyle(fontSize: 12)),
            ),
          ),
          for (final b in LapisanBahasa.values)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: FilterChip(
                label: Text(b.label),
                tooltip: 'Tampilkan/sembunyikan ${b.nama}',
                selected: _bahasaAktif.contains(b),
                onSelected: (_) {
                  setState(() {
                    if (_bahasaAktif.contains(b)) {
                      _bahasaAktif.remove(b);
                    } else {
                      _bahasaAktif.add(b);
                    }
                  });
                },
              ),
            ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Rumah Lam · Al-Fatihah (S001)'),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(96),
          child: Column(
            children: [
              _languageBar(),
              SizedBox(
                height: 48,
                child: FutureBuilder<List<Sticker>>(
                  future: _future,
                  builder: (context, snap) {
                    final ayatList = (snap.data ?? [])
                        .where((s) => !s.isAyatNumber)
                        .map((s) => s.ayat ?? 1)
                        .toSet()
                        .toList()
                      ..sort();
                    return ListView(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      children: [
                        for (final a in ayatList)
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                            child: FilterChip(
                              label: Text('Ayat $a'),
                              selected: _ayat == a,
                              onSelected: (_) => setState(() => _ayat = a),
                            ),
                          ),
                      ],
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
      body: FutureBuilder<List<Sticker>>(
        future: _future,
        builder: (context, snap) {
          if (snap.hasError) {
            return Center(child: Text('Gagal memuat: ${snap.error}'));
          }
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final all = snap.data!;
          final kartu = all.where((s) => (s.ayat ?? 1) == _ayat).toList();
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const _LegendCard(),
                const SizedBox(height: 12),
                Wrap(
                  textDirection: TextDirection.rtl,
                  spacing: 12,
                  runSpacing: 12,
                  children: [
                    for (final s in kartu) _buildExportable(s),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildExportable(Sticker s) {
    final key = _keyFor(s.id);
    return GestureDetector(
      onTap: () => _showDetail(s),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          RepaintBoundary(
            key: key,
            child: StickerCard(
              s,
              showInd: _tampilInd,
              showEng: _tampilEng,
              showAr: _tampilAr,
            ),
          ),
          const SizedBox(height: 4),
          if (!s.isAyatNumber)
            TextButton.icon(
              onPressed: () => downloadPng(key, '${s.id}.png'),
              icon: const Icon(Icons.download, size: 16),
              label: const Text('PNG', style: TextStyle(fontSize: 11)),
            ),
        ],
      ),
    );
  }

  void _showDetail(Sticker s) {
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(s.id, style: const TextStyle(fontSize: 13)),
        content: SingleChildScrollView(
          child: SelectableText(
            [
              'jenis : ${s.jenis}',
              'bg    : ${s.bg}  ·  shape: ${s.shape}',
              if (s.circle != null) 'circle: ${s.circle}',
              if (s.irab != null) 'irab  : ${s.irab}',
              'amil  : ${s.amil}',
              '',
              if (_tampilInd && s.ind.isNotEmpty) 'ID    : ${s.ind}',
              if (_tampilEng && s.eng.isNotEmpty) 'EN    : ${s.eng}',
              if (_tampilAr) 'AR    : ${s.ar.map((t) => t.text).join()}',
              '',
              if (_tampilAr)
                for (final t in s.ar)
                  '[${t.type}] ${t.text}  fill=${t.fill}  color=${t.color}  border=${t.border}',
            ].join('\n'),
            style: const TextStyle(fontSize: 12),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Tutup'),
          ),
        ],
      ),
    );
  }
}

class _LegendCard extends StatelessWidget {
  const _LegendCard();

  @override
  Widget build(BuildContext context) {
    const noWrap = TextStyle(fontSize: 11);
    return Card(
      color: const Color(0xFFFFF8E7),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Text(
          'Warna font = keadaan i\'rab   ·   hitam marfu\' · hijau manshub · kuning majrur · merah majzum/amr\n'
          'Circle = pengaruh yang diberikannya · kuning jar (kiri-bawah) · hijau nashab / merah jazm (kanan-atas)\n'
          'Latar = jenis kata · coklat isim/zharf · ungu fi\'il mudhari\'/amr · abu fi\'il madhi\n'
          'Ketuk kartu untuk detail · "PNG" mengunduh kartu 1000×1000',
          style: noWrap,
        ),
      ),
    );
  }
}
