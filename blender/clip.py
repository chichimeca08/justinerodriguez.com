# Cuts a short silent loop out of one of Justine's films for the site.
# blender.exe -b --factory-startup -P clip.py -- <src> <out.mp4> <start s> <length s> <width>
import sys
import bpy

src, out, start, length, width = sys.argv[sys.argv.index("--") + 1:]
start, length, width = float(start), float(length), int(width)

scene = bpy.context.scene
strips = scene.sequence_editor_create().strips
strip = strips.new_movie("clip", src, 1, 1)
info = bpy.data.movieclips.load(src)
fps = round(info.fps) or 30
w0, h0 = info.size
# The strip is drawn at its own size, so scale it down to the frame or it is cropped.
strip.transform.scale_x = strip.transform.scale_y = width / w0
r = scene.render
r.fps = fps
r.resolution_x = width
r.resolution_y = int(round(width * h0 / w0 / 2) * 2)
r.resolution_percentage = 100
scene.frame_start = int(start * fps) + 1
scene.frame_end = int((start + length) * fps)
scene.view_settings.view_transform = "Standard"
try:
    r.image_settings.media_type = "VIDEO"
except Exception:
    pass
r.image_settings.file_format = "FFMPEG"
r.ffmpeg.format = "MPEG4"
r.ffmpeg.codec = "H264"
r.ffmpeg.constant_rate_factor = "MEDIUM"
r.ffmpeg.ffmpeg_preset = "GOOD"
r.ffmpeg.audio_codec = "NONE"
r.ffmpeg.gopsize = fps * 2
r.filepath = out
bpy.ops.render.render(animation=True)
print("CLIP", out, r.resolution_x, r.resolution_y, fps)
