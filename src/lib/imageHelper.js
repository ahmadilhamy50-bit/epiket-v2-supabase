import { supabase, isSupabaseConfigured } from './supabaseClient';

/**
 * Mengompresi file gambar menggunakan HTML5 Canvas agar ringan (maks lebar 800px)
 */
export const compressImage = (file, maxWidth = 800, quality = 0.7) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal mengompresi gambar'));
              return;
            }
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve({ blob, dataUrl });
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

/**
 * Mengunggah foto hasil kompresi ke Supabase Storage dan mengembalikan URL publiknya
 */
export const uploadDokumentasiTl = async (file, laporanId) => {
  const { blob, dataUrl } = await compressImage(file);

  if (!isSupabaseConfigured || !supabase) {
    return dataUrl; // Fallback lokal jika Supabase tidak aktif
  }

  const fileName = `tl_${laporanId}_${Date.now()}.jpg`;
  const { error: uploadError } = await supabase.storage
    .from('epiket-dokumentasi')
    .upload(fileName, blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage
    .from('epiket-dokumentasi')
    .getPublicUrl(fileName);

  return data.publicUrl;
};