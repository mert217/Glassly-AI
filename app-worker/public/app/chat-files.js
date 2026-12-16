export const MAX_IMAGES = 3;
export const MAX_DOCUMENT_CHARS = 60000;

export function attachmentError(files, maxFiles = 5) {
  if (!Array.isArray(files)) return 'Dosya listesi geçersiz.';
  if (files.length > maxFiles) return `Bir mesajda en fazla ${maxFiles} dosya olabilir.`;
  let images = 0;
  let chars = 0;
  for (const file of files) {
    if (file?.kind === 'image') {
      if (++images > MAX_IMAGES) return 'Taranmış PDF sayfaları dahil en fazla 3 görsel ekleyebilirsin.';
      if (typeof file.data !== 'string' || !/^data:image\/(png|jpe?g|webp|gif);base64,.+/.test(file.data)) {
        return 'Görsel okunamadı. Dosyayı tekrar ekle.';
      }
      if (file.data.length >= 2.2e6) return 'Görsel çok büyük. Daha küçük bir görsel ekle.';
    } else if (file?.kind === 'text' && typeof file.text === 'string') {
      if (!file.text.trim()) return 'Bu dosyada okunabilir metin yok.';
      if (file.text.length > MAX_DOCUMENT_CHARS) return 'Bir belge en fazla 60.000 karakter olabilir. Belgeyi bölerek gönder.';
      chars += file.text.length;
      if (chars > 80000) return 'Eklerin toplamı 80.000 karakteri aşıyor. Belgeleri ayrı mesajlarda gönder.';
    } else {
      return 'Dosya okunamadı. Dosyayı tekrar ekle.';
    }
  }
  return null;
}
