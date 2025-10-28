import React, { useState, useCallback } from 'react';

// --- API Utility Function (handlePredict) ---
const handlePredict = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("http://127.0.0.1:8000/predict/", {
        method: "POST",
        body: formData,
        mode: "cors", // 🔑 Important pour cross-origin
    });

    // Vérifie que le serveur a répondu correctement
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Erreur HTTP ${response.status}`);
    }

    return await response.json();
};

// --- Main App Component ---
const App = () => {
    const [image, setImage] = useState(null);
    const [result, setResult] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleFileChange = (e) => {
        setImage(e.target.files[0]);
        setResult("");
        setError(null);
    };

// --- API Utility Function (handlePredict) ---
const handlePredict = async (file) => {
    console.log("handlePredict: fichier envoyé au backend :", file);

    const formData = new FormData();
    formData.append("file", file); // Clé 'file' doit correspondre au backend

    try {
        const response = await fetch("http://127.0.0.1:8000/predict/", {
            method: "POST",
            body: formData,
            mode: "cors",
            headers: {
                'Accept': 'application/json', // On attend du JSON
            }
        });

        console.log("handlePredict: réponse brute du fetch :", response);

        // Log le status HTTP
        console.log("handlePredict: status HTTP :", response.status);

        // Vérifier si la réponse est OK
        if (!response.ok) {
            // Essayons de lire la réponse JSON même si erreur HTTP
            let errorText = await response.text();
            console.error("handlePredict: réponse d'erreur brute :", errorText);
            throw new Error(`Erreur de prédiction (HTTP ${response.status})`);
        }

        // Essayer de parser le JSON
        const data = await response.json();
        console.log("handlePredict: JSON reçu :", data);

        return data;
    } catch (err) {
        console.error("handlePredict: erreur attrapée :", err);
        throw err; // on relance pour le catch de App
    }
};

// --- Main App Component ---
const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError(null);

    if (!image) {
        setResult("Veuillez choisir une image d'abord !");
        return;
    }

    setLoading(true);
    setResult("Analyse en cours...");

    try {
        console.log("handleSubmit: lancement de handlePredict");
        const data = await handlePredict(image);

        console.log("handleSubmit: données reçues du backend :", data);

        if (data.message) {
            setResult(`Résultat : ${data.message.toUpperCase()}`);
        } else {
            setResult("Réponse inattendue du serveur.");
        }
    } catch (err) {
        console.error("handleSubmit: échec de la prédiction :", err);
        setResult("Échec de la prédiction.");
        setError(err.message || "Une erreur inconnue est survenue.");
    } finally {
        setLoading(false);
    }
}, [image]);

    let resultColor = 'text-gray-800';
    if (result.includes("CHAT")) resultColor = 'text-blue-600 font-extrabold';
    else if (result.includes("CHIEN")) resultColor = 'text-red-600 font-extrabold';
    else if (error) resultColor = 'text-red-500';

    return (
        <div className='min-h-screen bg-gray-50 flex flex-col items-center justify-start py-10'>
            <h1 className="text-3xl font-bold mb-8">Classificateur de Chat et Chien</h1>

            <div className="bg-white p-8 rounded-xl shadow-2xl flex flex-col items-center gap-6">
                {/* Aperçu image */}
                {image && (
                    <img
                        src={URL.createObjectURL(image)}
                        alt="Aperçu"
                        className="w-56 h-56 object-cover rounded-xl border-4 border-amber-300"
                    />
                )}

                <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 transition duration-150"
                />

                <button
                    onClick={handleSubmit}
                    disabled={loading || !image}
                    className={`px-6 py-3 font-semibold text-white rounded-full shadow-md transition 
                        ${loading ? 'bg-amber-400 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-700'}`}
                >
                    {loading ? "Analyse..." : "Lancer la prédiction"}
                </button>

                {(result || error) && (
                    <div className={`mt-4 p-4 rounded-lg w-full max-w-sm text-center border
                        ${error ? 'bg-red-50 border-red-300' : 'bg-green-50 border-green-300'}`}>
                        <p className={`text-xl font-bold ${resultColor}`}>{result}</p>
                        {error && <p className="text-sm text-red-600 mt-1">Détail : {error}</p>}
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;
