// Story 3.16 (DL4; Task 1.6) — the Aadhaar gate's three native ports. ⛔ Text, digits or a barcode payload is ever kept, logged
// or returned beyond what the JS gate decides on (I3): OCR text goes to the gate in memory and is dropped there; a barcode
// comes back as its BOX and its format only — `rawValue` / `displayValue` are never read.
// Coordinates: every result is in the UPRIGHT image's pixels (ML Kit reads the file with its EXIF orientation applied; the
// blanker decodes with the same orientation applied) and carries that image's size, so the JS mapping is rotation 0.
package org.teacherswelfaretrust.aadhaargate

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Point
import android.graphics.Rect
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream

class AadhaarGateModule : Module() {
  private val context
    get() = requireNotNull(appContext.reactContext) { "no React context" }

  private fun rectMap(r: Rect?): Map<String, Any> =
    if (r == null) mapOf("x" to 0, "y" to 0, "width" to 0, "height" to 0)
    else mapOf("x" to r.left, "y" to r.top, "width" to r.width(), "height" to r.height())

  private fun pointsList(points: Array<Point>?): List<Map<String, Int>>? =
    points?.map { mapOf("x" to it.x, "y" to it.y) }

  /** Decode the file UPRIGHT (its EXIF orientation applied) — the same space ML Kit's `fromFilePath` reads. */
  private fun decodeUpright(uri: Uri): Bitmap {
    val raw = context.contentResolver.openInputStream(uri).use { BitmapFactory.decodeStream(it) }
      ?: throw IllegalArgumentException("the image could not be decoded")
    val orientation = context.contentResolver.openInputStream(uri).use { stream ->
      if (stream == null) ExifInterface.ORIENTATION_NORMAL
      else ExifInterface(stream).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
    }
    val m = Matrix()
    when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90 -> m.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> m.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> m.postRotate(270f)
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> m.postScale(-1f, 1f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> m.postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> { m.postRotate(90f); m.postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_TRANSVERSE -> { m.postRotate(270f); m.postScale(-1f, 1f) }
      else -> return raw
    }
    val upright = Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, m, true)
    if (upright !== raw) raw.recycle()
    return upright
  }

  override fun definition() = ModuleDefinition {
    Name("AadhaarGate")

    /** Latin text: `{ width, height, lines: [{ text, elements: [{ text, frame, cornerPoints }] }] }`. */
    AsyncFunction("recognizeText") { uri: String, promise: Promise ->
      try {
        val image = InputImage.fromFilePath(context, Uri.parse(uri))
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
          .process(image)
          .addOnSuccessListener { result ->
            val lines = result.textBlocks.flatMap { block ->
              block.lines.map { line ->
                mapOf(
                  "text" to line.text,
                  "elements" to line.elements.map { el ->
                    mapOf("text" to el.text, "frame" to rectMap(el.boundingBox), "cornerPoints" to pointsList(el.cornerPoints))
                  },
                )
              }
            }
            promise.resolve(mapOf("width" to image.width, "height" to image.height, "lines" to lines))
          }
          .addOnFailureListener { e -> promise.reject("ERR_AADHAAR_GATE_OCR", e.message ?: "text recognition failed", e) }
      } catch (e: Exception) {
        promise.reject("ERR_AADHAAR_GATE_OCR", e.message ?: "text recognition failed", e)
      }
    }

    /** Every QR / 2-D code's BOX: `{ width, height, hits: [{ kind: 'qr' | 'other', frame, cornerPoints }] }` — ⛔ the payload. */
    AsyncFunction("detectBarcodes") { uri: String, promise: Promise ->
      try {
        val image = InputImage.fromFilePath(context, Uri.parse(uri))
        val options = BarcodeScannerOptions.Builder()
          .setBarcodeFormats(Barcode.FORMAT_QR_CODE, Barcode.FORMAT_PDF417, Barcode.FORMAT_DATA_MATRIX, Barcode.FORMAT_AZTEC)
          .build()
        BarcodeScanning.getClient(options)
          .process(image)
          .addOnSuccessListener { codes ->
            val hits = codes.map { code ->
              mapOf(
                "kind" to (if (code.format == Barcode.FORMAT_QR_CODE) "qr" else "other"),
                "frame" to rectMap(code.boundingBox),
                "cornerPoints" to pointsList(code.cornerPoints),
              )
            }
            promise.resolve(mapOf("width" to image.width, "height" to image.height, "hits" to hits))
          }
          .addOnFailureListener { e -> promise.reject("ERR_AADHAAR_GATE_BARCODE", e.message ?: "barcode detection failed", e) }
      } catch (e: Exception) {
        promise.reject("ERR_AADHAAR_GATE_BARCODE", e.message ?: "barcode detection failed", e)
      }
    }

    /** Paint each rect opaque black on the UPRIGHT image and write a JPEG to `outUri`: `{ uri, width, height }`. */
    AsyncFunction("blank") { uri: String, rects: List<Map<String, Double>>, outUri: String, promise: Promise ->
      try {
        val src = decodeUpright(Uri.parse(uri))
        val out = src.copy(Bitmap.Config.ARGB_8888, true)
        src.recycle()
        val canvas = Canvas(out)
        val paint = Paint().apply { color = Color.BLACK; style = Paint.Style.FILL }
        for (r in rects) {
          val x = (r["x"] ?: 0.0).toFloat()
          val y = (r["y"] ?: 0.0).toFloat()
          canvas.drawRect(x, y, x + (r["width"] ?: 0.0).toFloat(), y + (r["height"] ?: 0.0).toFloat(), paint)
        }
        val path = Uri.parse(outUri).path ?: throw IllegalArgumentException("outUri is not a file URI")
        FileOutputStream(File(path)).use { stream -> out.compress(Bitmap.CompressFormat.JPEG, 90, stream) }
        val width = out.width
        val height = out.height
        out.recycle()
        promise.resolve(mapOf("uri" to outUri, "width" to width, "height" to height))
      } catch (e: Exception) {
        promise.reject("ERR_AADHAAR_GATE_BLANK", e.message ?: "blanking failed", e)
      }
    }

    /** The UPRIGHT size of an image (EXIF orientation applied) — the space `blank` draws in. */
    AsyncFunction("imageSize") { uri: String, promise: Promise ->
      try {
        val bmp = decodeUpright(Uri.parse(uri))
        val size = mapOf("width" to bmp.width, "height" to bmp.height)
        bmp.recycle()
        promise.resolve(size)
      } catch (e: Exception) {
        promise.reject("ERR_AADHAAR_GATE_SIZE", e.message ?: "the image could not be read", e)
      }
    }
  }
}
