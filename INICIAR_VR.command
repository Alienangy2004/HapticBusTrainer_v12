#!/bin/bash
# DIAGNOS - servidor para el modo VR (Mac). Deja esta ventana abierta.
cd "$(dirname "$0")"
(sleep 2; open "http://localhost:8000") &
python3 servidor_vr.py
