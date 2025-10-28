import os
from rest_framework.decorators import api_view
from rest_framework.response import Response
import numpy as np
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense, Dropout, BatchNormalization, Input
from tensorflow.keras.applications import MobileNet
from tensorflow.keras.preprocessing.image import load_img, img_to_array

# --- Configuration ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, 'model', 'CatAndDogWithPretraineModel.keras')
IMAGE_SIZE = 180

# --- Reconstruction de l'architecture ---
base_model = MobileNet(include_top=False, input_shape=(IMAGE_SIZE, IMAGE_SIZE, 3), weights='imagenet')
for layer in base_model.layers:
    layer.trainable = False

model = Sequential()
model.add(Input(shape=(IMAGE_SIZE, IMAGE_SIZE, 3)))
model.add(base_model)
model.add(GlobalAveragePooling2D())
model.add(Dense(128, activation='relu'))
model.add(BatchNormalization())
model.add(Dropout(0.2))
model.add(Dense(1, activation='sigmoid'))

# Construire et charger les poids
model.build((None, IMAGE_SIZE, IMAGE_SIZE, 3))
try:
    model.load_weights(MODEL_PATH)
    print("✅ Poids du modèle chargés avec succès.")
except Exception as e:
    raise RuntimeError(f"❌ Échec du chargement des poids : {e}")


@api_view(['POST'])
def prediction(request):
    print("--- DEBUG START ---")
    print("Files received:", request.FILES)
    print("--- DEBUG END ---")
    
    try:
        # Récupérer le fichier
        image_file = request.FILES['file']
        file_handle = image_file.file

        # Charger et prétraiter l'image
        img = load_img(file_handle, target_size=(IMAGE_SIZE, IMAGE_SIZE))
        img_array = img_to_array(img)
        img_normalized = img_array / 255.0
        img_batch = np.expand_dims(img_normalized, axis=0)

        # Affichage pour debug
        print("Shape de l'image prétraitée :", img_array.shape)
        print("Shape du batch :", img_batch.shape)

        # Prédiction
        predict = model.predict(img_batch)
        print("Prédiction brute :", predict)

        # Cas binaire (0 = chat, 1 = chien)
        result = 'chien' if predict[0][0] > 0.5 else 'chat'
        print("Résultat final :", result)

        return Response({
            'message': result,
            'prediction_raw': predict.tolist()  # Pour voir les valeurs exactes dans le frontend
        })

    except Exception as e:
        print(f"Erreur interne lors du traitement : {e}")
        return Response({'error': str(e)}, status=400)
