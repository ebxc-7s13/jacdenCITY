"""Turns the portfolio repo's media into the light files the game loads.
usage: python3 tools/prepare_media.py <portfolio repo> <blackpine repo>"""
import sys, os, json, subprocess, shutil
from PIL import Image, ImageOps
P, B = sys.argv[1] + '/public/research/', sys.argv[2] + '/assets/'
IMG = {
 'oral-workflow':'oral-cancer/fig6_workflow_overview.png','oral-progression':'oral-cancer/fig5b_screening_progression.png','oral-model':'oral-cancer/model.png',
 'oral-noise':'oral-cancer/noiseanalysis.png','oral-raw':'oral-cancer/rawcolorrep.png','oral-redox':'oral-cancer/redoox.png','oral-greensoft':'oral-cancer/greenimsgingsoft.png','oral-segsoft':'oral-cancer/segmentingsoft.png',
 'mg-cad':'microgravity/WhatsApp Image 2026-05-15 at 10.04.52.jpeg',
 'ms-common':'microscope/20260702_11h59m25s_grim.png','ms-blue':'microscope/20260702_12h02m03s_grim.png','ms-red':'microscope/20260702_12h53m03s_grim.png',
 'ms-full':'microscope/WhatsApp Image 2026-08-21 at 13.58.09.jpeg','ms-close':'microscope/WhatsApp Image 2026-08-21 at 13.58.09 (1).jpeg',
 'ms-lowsnr':'microscope/led-excitation-wavelengths.png','ms-litdl':'microscope/oral-cancer-statistics.png','ms-litgan':'microscope/sample-collection-workflow.png','ms-samples':'microscope/afi-cell-images.png',
 'ms-tables':'microscope/fascanet-architecture.png','ms-gan':'microscope/denoising-results.png','ms-classifiers':'microscope/denoising-metrics-table.png','ms-parts':'microscope/redox-ratio-preservation.png',
 'ms-channels':'microscope/edge-segmentation-brightfield.png','ms-synthetic':'microscope/edge-fluorescence-analysis.png',
 'pi-blue':'microscope/raspi/blue capturing.png','pi-green':'microscope/raspi/green capturing.png','pi-red':'microscope/raspi/red ccacpturing.png','pi-common':'microscope/raspi/ommon ROI capturing for all colors .png',
 'pi-live':'microscope/raspi/live roi capturing.png','pi-bright':'microscope/raspi/breightfeild iamging.png','pi-seg':'microscope/raspi/segmentaion on edge.png','pi-denoise':'microscope/raspi/denosing.png',
 'pi-denoise2':'microscope/raspi/denosing on edge wiht modl inference.png','pi-settings':'microscope/raspi/settings and features avialable for image acqasition.png',
 'pi-normal':'microscope/raspi/noraml cell.png','pi-cancer':'microscope/raspi/cancer cell.png','pi-smoker':'microscope/raspi/smoker cell.png',
 'coal-site':'coal-volume/WhatsApp Image 2026-08-21 at 13.58.34.jpeg','coal-scan':'coal-volume/scan_map.png','coal-session':'coal-volume/session_20260801_220024.png',
 'ecg-features':'ecg-cannabis-detection/corer.png','ecg-accuracy':'ecg-cannabis-detection/download.png','ecg-baseline':'ecg-cannabis-detection/feature-extraction.png','ecg-waves':'ecg-cannabis-detection/classifier-results.png'}
VID = {'mg-cad-motion':'microgravity/WhatsApp Video 2026-05-16 at 16.51.39.mp4','mg-hybrid':'microgravity/WhatsApp Video 2026-08-21 at 13.58.28.mp4','mg-live':'microgravity/WhatsApp Video 2026-08-21 at 13.58.34.mp4','ms-demo':'microscope/WhatsApp Video 2026-08-21 at 13.58.22.mp4'}
sizes = {}
for k, f in IMG.items():
    im = ImageOps.exif_transpose(Image.open(P + f)).convert('RGB'); sizes[k] = round(im.width / im.height, 4)
    a = im.copy(); a.thumbnail((1500, 1500), Image.LANCZOS); a.save(f'assets/img/{k}.webp', quality=80, method=6)
    a = im.copy(); a.thumbnail((640, 640), Image.LANCZOS); a.save(f'assets/img/{k}.s.webp', quality=74, method=6)
for k, f in VID.items():
    subprocess.run(['ffmpeg','-v','error','-y','-i',P+f,'-an','-c:v','libx264','-profile:v','main','-pix_fmt','yuv420p','-crf','25','-r','30','-movflags','+faststart',f'assets/video/{k}.mp4'],check=True)
    r = subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',f'assets/video/{k}.mp4'],capture_output=True,text=True).stdout.strip().split(',')
    sizes[k] = round(int(r[0]) / int(r[1]), 4)
    subprocess.run(['ffmpeg','-v','error','-y','-ss','3','-i',f'assets/video/{k}.mp4','-frames:v','1','-q:v','5',f'assets/video/{k}.jpg'],check=True)
json.dump(sizes, open('assets/img/aspect.json','w'))
CAST = 'Male_Adult_17 Female_Adult_05 Business_Female_01 Business_Female_03 Business_Male_01 Business_Male_04 Chef_Female_01 Construction_Male_01 Delivery_Male_01 Female_Adult_03 Female_Adult_11 Male_Adult_14 Male_Adult_20 Police_Male_01 Male_Child_02 Female_Child_01'.split()
for n in CAST:
    big = n in ('Male_Adult_17','Female_Adult_05')
    Image.open(B+f'p_{n}_c.webp').resize((1536,1024) if big else (768,512), Image.LANCZOS).save(f'assets/people/{n}_c.webp', quality=82, method=6)
    Image.open(B+f'p_{n}_n.webp').convert('RGB').resize((768,512) if big else (384,256), Image.LANCZOS).save(f'assets/people/{n}_n.webp', quality=82, method=6)
    shutil.copy(B+f'p_{n}.txt', f'assets/people/{n}.txt')
j = json.load(open(B+'people.json')); j['people'] = {k: j['people'][k] for k in CAST}
json.dump(j, open('assets/people/people.json','w'), separators=(',',':')); shutil.copy(B+'people.txt','assets/people/clips.txt')
for t, s in {'asphalt':1024,'pave':1024,'conc':512}.items():
    Image.open(B+t+'.webp').convert('RGB').resize((s,s),Image.LANCZOS).save(f'assets/tex/{t}.webp',quality=80,method=6)
    Image.open(B+t+'_n.webp').convert('RGB').resize((s//2,s//2),Image.LANCZOS).save(f'assets/tex/{t}_n.webp',quality=86,method=6)
