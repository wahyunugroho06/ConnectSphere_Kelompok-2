/**
 * cloudinaryService.js
 *
 * Handle upload gambar ke Cloudinary menggunakan REST API (unsigned upload).
 * Tidak butuh SDK tambahan — cukup pakai fetch bawaan React Native.
 *
 * SETUP CLOUDINARY (lakukan sekali di dashboard Cloudinary):
 * 1. Daftar di https://cloudinary.com (gratis, 25 GB storage, 25 GB bandwidth/bulan)
 * 2. Masuk ke dashboard → Settings → Upload → Upload presets
 * 3. Klik "Add upload preset"
 *    - Signing Mode: UNSIGNED (wajib untuk upload dari mobile tanpa server)
 *    - Folder: "connectsphere" (opsional tapi rapi)
 *    - Klik Save
 * 4. Salin nilai-nilai berikut ke konstanta di bawah:
 *    - CLOUDINARY_CLOUD_NAME → dari halaman dashboard (pojok kanan atas)
 *    - CLOUDINARY_UPLOAD_PRESET → nama preset yang baru kamu buat
 */

// =============================================
// GANTI NILAI DI BAWAH INI DENGAN MILIK KAMU
// =============================================
const CLOUDINARY_CLOUD_NAME = 'ovhninwa';
const CLOUDINARY_UPLOAD_PRESET = 'connectsphere';
// =============================================

const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

/**
 * Upload gambar ke Cloudinary.
 *
 * @param {string} uri - URI lokal gambar (dari expo-image-picker atau expo-camera)
 * @param {string} folder - Subfolder di Cloudinary (mis. 'posts', 'avatars')
 * @param {function} onProgress - Callback (0-100) untuk progress bar (opsional)
 * @returns {Promise<string>} - URL gambar yang sudah diupload (HTTPS, bisa langsung dipakai di <Image>)
 */
export const uploadImageToCloudinary = async (uri, folder = 'posts', onProgress = null) => {
  // Konversi uri ke Blob/FormData yang bisa dikirim lewat HTTP
  const filename = uri.split('/').pop();
  const ext = filename.split('.').pop()?.toLowerCase() || 'jpg';
  const mimeType = ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : 'image/jpeg';

  const formData = new FormData();
  formData.append('file', {
    uri,
    type: mimeType,
    name: filename,
  });
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', `connectsphere/${folder}`);

  // Pakai XMLHttpRequest supaya bisa track progress upload
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open('POST', CLOUDINARY_UPLOAD_URL);

    // Track upload progress (0-100)
    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100);
          onProgress(pct);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status === 200) {
        const res = JSON.parse(xhr.responseText);
        // secure_url adalah URL HTTPS final gambar yang ter-upload
        resolve(res.secure_url);
      } else {
        reject(new Error(`Cloudinary upload gagal: status ${xhr.status} — ${xhr.responseText}`));
      }
    };

    xhr.onerror = () => reject(new Error('Cloudinary upload error: koneksi gagal'));
    xhr.ontimeout = () => reject(new Error('Cloudinary upload timeout'));

    xhr.timeout = 60000; // 60 detik timeout
    xhr.send(formData);
  });
};

/**
 * Upload foto profil ke Cloudinary.
 * Shortcut dari uploadImageToCloudinary dengan folder 'avatars'.
 *
 * @param {string} uri - URI lokal gambar
 * @param {string} uid - UID user (dipakai sebagai nama file supaya overwrite otomatis)
 * @returns {Promise<string>} - URL foto profil
 */
export const uploadAvatar = async (uri, uid) => {
  const filename = uri.split('/').pop();
  const ext = filename.split('.').pop()?.toLowerCase() || 'jpg';
  const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';

  const formData = new FormData();
  formData.append('file', {
    uri,
    type: mimeType,
    name: `avatar_${uid}.${ext}`,
  });
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'connectsphere/avatars');
  // public_id pakai uid supaya tiap upload foto profil baru otomatis
  // menimpa yang lama di Cloudinary (tidak ada file duplikat)
  formData.append('public_id', `avatar_${uid}`);

  const response = await fetch(CLOUDINARY_UPLOAD_URL, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Cloudinary avatar upload gagal: ${text}`);
  }

  const data = await response.json();
  return data.secure_url;
};
