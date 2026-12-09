# -*- coding: utf-8 -*-
"""
Lokalizacja twarzy i wyznaczanie miejsca na czapkę.

Podstawą jest MediaPipe Face Detection (BlazeFace): szybki (~2–4 ms na CPU),
zwraca prostokąt twarzy oraz 6 punktów kluczowych, w tym ŚRODKI OCZU. Oczy są
dla nas kluczowe:

  * odległość między oczami (d) to stabilna miara skali głowy – lepsza niż
    sam prostokąt, który "pływa" między klatkami,
  * nachylenie odcinka oko–oko to przechylenie głowy (roll) – czapka obraca się
    razem z głową,
  * czoło leży na prostej prostopadłej do linii oczu, ok. 0,85·d nad nią –
    tam kotwiczymy dolną krawędź (otok) czapki.

Twarze z daleka – wykrywanie na powiększonych wycinkach
--------------------------------------------------------
Detektor zmniejsza CAŁY kadr do 128×128 pikseli. Twarz osoby stojącej 2–4 m od
kamery (w kadrze 1280×720 ok. 50–120 px) zmienia się wtedy w plamkę szerokości
kilku pikseli i nie zostaje wykryta. Dlatego oprócz całego kadru przeszukujemy
WYCINKI o boku ok. 3,5–4 szerokości twarzy – po powiększeniu twarz zajmuje w nich
ok. 1/4 obrazu, czyli tyle, ile detektor lubi najbardziej. Pomiary: na wycinkach
wykrywane są twarze szerokie już na 28 px, na całym kadrze – dopiero od ok. 200 px.
Gdzie szukać (search_regions):
  * czapka już siedzi na głowie -> wycinek wokół ostatniej pozycji twarzy,
  * czapka jest dopiero zakładana -> wycinki przy dłoni pokazującej znak V
    (głowa jest zwykle obok dłoni), po kolei: nad dłonią, z lewej, z prawej.

Gdy MediaPipe Face Detection jest niedostępne, używamy Haar Cascade (prostokąt
twarzy, położenie oczu szacowane z proporcji twarzy, bez przechylenia).
"""

from __future__ import annotations

import math
import os
from dataclasses import dataclass

import cv2
import numpy as np


@dataclass
class Face:
    box: tuple            # (x, y, w, h) w pikselach
    eye_left: np.ndarray  # oko po LEWEJ stronie ekranu (po odbiciu lustrzanym)
    eye_right: np.ndarray


@dataclass
class HeadPose:
    forehead: np.ndarray  # punkt na czole, w którym ląduje otok czapki
    face_width: float     # szerokość głowy w pikselach
    angle: float          # przechylenie głowy w stopniach (dodatnie = zgodnie z ruchem wskazówek)


def search_regions(head_targets, hand, frame_idx: int) -> list:
    """
    Kwadraty (x0, y0, x1, y1) do przeszukania w tej klatce.

    head_targets – lista (środek_x, środek_y, szerokość_twarzy) śledzonych twarzy,
    hand – dłoń pokazująca znak V (HandInfo) albo None.
    """
    def square(cx, cy, size):
        half = size / 2
        return (cx - half, cy - half, cx + half, cy + half)

    regions = [square(cx, cy, max(3.5 * fw, 120)) for cx, cy, fw in head_targets]
    if not head_targets and hand is not None:
        # Szerokość twarzy to ok. 1,6 "rozmiaru dłoni" (nadgarstek -> nasada palca
        # środkowego), więc wycinek 6 × rozmiar dłoni ≈ 3,75 szerokości twarzy.
        # Jeden kandydat na klatkę (na zmianę) – koszt jak jednej dodatkowej detekcji.
        s = hand.hand_size
        hx, hy = float(hand.palm_center[0]), float(hand.palm_center[1])
        candidates = [(hx, hy - 0.5 * s), (hx - 3.5 * s, hy - 0.5 * s), (hx + 3.5 * s, hy - 0.5 * s)]
        regions.append(square(*candidates[frame_idx % len(candidates)], 6 * s))
    return regions


def _center(f) -> np.ndarray:
    return np.array([f.box[0] + f.box[2] / 2, f.box[1] + f.box[3] / 2])


def _dedupe(faces: list) -> list:
    """Ta sama twarz znaleziona w kilku wycinkach -> zostaje jedna (największa)."""
    kept = []
    for f in sorted(faces, key=lambda f: -f.box[2]):
        if all(np.hypot(*(_center(f) - _center(k))) > 0.5 * max(f.box[2], k.box[2]) for k in kept):
            kept.append(f)
    return kept


def head_pose(face: Face, forehead_up: float) -> HeadPose:
    el, er = face.eye_left, face.eye_right
    v = er - el
    d = max(float(np.hypot(*v)), 1.0)
    theta = math.atan2(v[1], v[0])  # oś y w obrazie rośnie w dół -> dodatni kąt = przechył w prawo
    up = np.array([math.sin(theta), -math.cos(theta)])  # prostopadła do linii oczu, "w górę głowy"
    eyes_center = (el + er) / 2
    forehead = eyes_center + up * (forehead_up * d)
    # Szerokość głowy: prostokąt z detektora, ale nie mniej niż 2,2 rozstawu oczu
    # (prostokąt bywa za wąski przy twarzy lekko odwróconej od kamery).
    face_w = max(float(face.box[2]), 2.2 * d)
    return HeadPose(forehead, face_w, math.degrees(theta))


class FaceLocator:
    """MediaPipe Face Detection z zapasowym Haar Cascade."""

    def __init__(self, mp_face_detection=None, haar_dirs=(), model_selection: int = 0,
                 min_confidence: float = 0.6):
        self.detector = None
        self.cascade = None
        if mp_face_detection is not None:
            try:
                # model_selection=0: model krótkiego zasięgu (do ~2 m) – idealny dla lustra
                self.detector = mp_face_detection.FaceDetection(
                    model_selection=model_selection, min_detection_confidence=min_confidence)
            except Exception as exc:  # pragma: no cover - zależy od instalacji
                print(f"[uwaga] MediaPipe Face Detection niedostępne ({exc}).")
        if self.detector is None:
            name = "haarcascade_frontalface_default.xml"
            for d in haar_dirs:
                path = os.path.join(d, name)
                if os.path.isfile(path):
                    c = cv2.CascadeClassifier(path)
                    if not c.empty():
                        self.cascade = c
                        print("[info] Detekcja twarzy: Haar Cascade.")
                        break
        if self.detector is not None:
            print("[info] Detekcja twarzy: MediaPipe Face Detection.")
        elif self.cascade is None:
            print("[uwaga] Brak detektora twarzy – czapka będzie nakładana nad palcami.")

    @property
    def available(self) -> bool:
        return self.detector is not None or self.cascade is not None

    def _detect(self, rgb: np.ndarray, ox: float, oy: float) -> list:
        """Detekcja MediaPipe na obrazie (całym kadrze albo wycinku przesuniętym o ox, oy)."""
        h, w = rgb.shape[:2]
        faces = []
        res = self.detector.process(rgb)
        for det in res.detections or []:
            ld = det.location_data
            bb = ld.relative_bounding_box
            box = (ox + bb.xmin * w, oy + bb.ymin * h, bb.width * w, bb.height * h)
            kp = ld.relative_keypoints  # 0, 1 = oczy; 2 = nos; 3 = usta; 4, 5 = uszy
            e1 = np.array([ox + kp[0].x * w, oy + kp[0].y * h], np.float32)
            e2 = np.array([ox + kp[1].x * w, oy + kp[1].y * h], np.float32)
            el, er = (e1, e2) if e1[0] <= e2[0] else (e2, e1)
            faces.append(Face(box, el, er))
        return faces

    def locate(self, rgb: np.ndarray, bgr: np.ndarray, regions=(), full_frame: bool = True) -> list:
        """
        Twarze na klatce: na całym kadrze (full_frame) i w podanych wycinkach
        (x0, y0, x1, y1) – patrz search_regions. Wyniki są w pikselach całej klatki.
        """
        h, w = bgr.shape[:2]
        faces = []
        if self.detector is not None:
            if full_frame:
                faces += self._detect(rgb, 0, 0)
            for x0, y0, x1, y1 in regions:
                x0, y0 = max(0, int(x0)), max(0, int(y0))
                x1, y1 = min(w, int(x1)), min(h, int(y1))
                if x1 - x0 >= 32 and y1 - y0 >= 32:
                    faces += self._detect(np.ascontiguousarray(rgb[y0:y1, x0:x1]), x0, y0)
            return _dedupe(faces)
        if self.cascade is not None:
            small = cv2.resize(bgr, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
            gray = cv2.equalizeHist(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY))
            for (x, y, fw, fh) in self.cascade.detectMultiScale(gray, 1.15, 6, minSize=(40, 40)):
                x, y, fw, fh = (float(v) * 2 for v in (x, y, fw, fh))
                # Oczy w typowych proporcjach twarzy: ~38% wysokości, 30% / 70% szerokości
                ey = y + 0.38 * fh
                faces.append(Face((x, y, fw, fh), np.array([x + 0.3 * fw, ey], np.float32),
                                  np.array([x + 0.7 * fw, ey], np.float32)))
        return faces

    def close(self):
        if self.detector is not None:
            self.detector.close()
