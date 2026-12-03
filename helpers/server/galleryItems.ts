import fs from 'fs';
import path from 'path';

const IMAGE_BASE_PATH = process.env.NODE_ENV === 'development'
  ? 'public/gallery'
  : path.join(process.cwd(), 'gallery');

const buildCollectionSubject = (): string => {
  const subject = new URL('https://atomicdata.dev/collections');
  const searchParams = new URLSearchParams({
    property: 'https://atomicdata.dev/properties/parent',
    value: process.env.GALLERY_FOLDER_SUBJECT!,
    page_size: '100',
  });

  subject.search = searchParams.toString();

  return subject.toString();
};

const FILE_SUBJECT_PREFIX = 'https://atomicdata.dev/files/';
const DOWNLOAD_URL_PREFIX = 'https://atomicdata.dev/download/files/';

// Members are file subjects (https://atomicdata.dev/files/<name>); older servers returned nested objects.
const memberToDownloadURL = (member: unknown): string | undefined => {
  if (typeof member === 'string') {
    return member.startsWith(FILE_SUBJECT_PREFIX)
      ? member.replace(FILE_SUBJECT_PREFIX, DOWNLOAD_URL_PREFIX)
      : undefined;
  }

  if (member && typeof member === 'object') {
    const downloadURL = (member as Record<string, unknown>)[ 'https://atomicdata.dev/properties/downloadURL' ];

    return typeof downloadURL === 'string' ? downloadURL : undefined;
  }

  return undefined;
};

const getAllImages = async (): Promise<string[]> => {
  try {
    const collection = await fetch(buildCollectionSubject(), {
      headers: {
        Accept: 'application/json',
      },
    }).then(res => res.json());

    const members: unknown[] = Array.isArray(collection.members) ? collection.members : [];

    return members
      .map(memberToDownloadURL)
      .filter((i): i is string => i !== undefined);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error(e);

    return [];
  }
};

const atomicToProxyURL = (atomicURL: string): string => {
  const filename = atomicURL.replace(DOWNLOAD_URL_PREFIX, '');

  return `api/images/${filename}`;
};

export const getGalleryItems = async (amount: number): Promise<string[]> => {
  const allImages = await getAllImages();
  const images: string[] = [];

  const count = Math.min(amount, allImages.length);

  for (let i = 0; i < count; i++) {
    const randomIndex = Math.floor(Math.random() * allImages.length);
    const [ randomImage ] = allImages.splice(randomIndex, 1);

    images.push(randomImage);
  }

  return images.map(atomicToProxyURL);
};

export const filenameToAtomicURL = (filename: string): string => {
  const url = new URL(`https://atomicdata.dev/download/files/${filename}`);

  return url.href;
};
