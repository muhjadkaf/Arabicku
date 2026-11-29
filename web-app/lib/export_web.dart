// Ekspor PNG hanya untuk web.
// ignore: avoid_web_libraries_in_flutter, deprecated_member_use
import 'dart:html' as html;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

Future<void> downloadPng(GlobalKey key, String filename) async {
  final ctx = key.currentContext;
  if (ctx == null) return;
  final boundary = ctx.findRenderObject() as RenderRepaintBoundary?;
  if (boundary == null) return;
  // Target 1000px (Tab 1: kanvas 1000x1000), dari tinggi tampil 150.
  final image = await boundary.toImage(pixelRatio: 1000 / 150);
  final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
  if (byteData == null) return;
  final bytes = byteData.buffer.asUint8List();
  final blob = html.Blob([bytes], 'image/png');
  final url = html.Url.createObjectUrlFromBlob(blob);
  html.AnchorElement(href: url)
    ..download = filename
    ..click();
  html.Url.revokeObjectUrl(url);
}

Uint8List pngBytesHint() => Uint8List(0);
