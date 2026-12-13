import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { registerPlugin } from '@capacitor/core';
const NativeBackupSave = registerPlugin('PasskeepBackupSave');
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
window.PasskeepBiometricAuth = BiometricAuth;
window.PasskeepSecureStorage = SecureStorage;
window.PasskeepFiles = {
  async loadXLSX() {
    if (!window.XLSX) {
      const module = await import('xlsx');
      window.XLSX = module.default || module;
    }
    return window.XLSX;
  },
  async copy(text) {
    if (!window.Capacitor?.isNativePlatform?.()) throw new Error('Copie native indisponible.');
    return await NativeBackupSave.copyText({ text: String(text ?? '') });
  },
  async clearIfMatches(text) {
    if (!window.Capacitor?.isNativePlatform?.()) throw new Error('Presse-papiers natif indisponible.');
    return await NativeBackupSave.clearTextIfMatches({ text: String(text ?? '') });
  },
  async openBackup() {
    if (!window.Capacitor?.isNativePlatform?.()) throw new Error('Sélecteur Android indisponible.');
    const picked = await NativeBackupSave.openBackup();
    const decoded = atob(picked.data || '');
    const bytes = new Uint8Array(decoded.length);
    for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
    return { name: picked.name || 'Sauvegarde Passkeep', text: new TextDecoder('utf-8').decode(bytes) };
  },
  async save(blob, name) {
    if (!window.Capacitor?.isNativePlatform?.()) throw new Error('Enregistrement natif indisponible.');
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Lecture du fichier chiffré impossible.'));
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.readAsDataURL(blob);
    });
    return await NativeBackupSave.saveFile({ name, data });
  },
  async share(blob, name) {
    if (!window.Capacitor?.isNativePlatform?.()) throw new Error('Partage natif indisponible.');
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Lecture du fichier chiffré impossible.'));
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.readAsDataURL(blob);
    });
    await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, recursive: true });
    const file = await Filesystem.getUri({ path: name, directory: Directory.Cache });
    return await Share.share({ title: 'Sauvegarde Passkeep chiffrée', text: 'Fichier de sauvegarde Passkeep chiffré. Le secret maître reste nécessaire pour le restaurer.', url: file.uri, dialogTitle: 'Partager la sauvegarde chiffrée' });
  }
};
window.dispatchEvent(new Event('passkeep-native-ready'));
