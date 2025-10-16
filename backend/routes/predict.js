
const express=require('express');
const router=express.Router();
const axios = require('axios');
const multer = require('multer');

const UNSPLASH_ACCESS_KEY = "ejfr5tnPKDWkukbf4XyjXmNPmgNmpAo-D3Mz16yK8e4";

function checkfiletype(file, cb) {
    // Allowed ext
    const filetypes = /jpeg|jpg|png/;       
    // Check extension
    const extname = filetypes.test(file.originalname.toLowerCase());
    // Check mime
    const mimetype = filetypes.test(file.mimetype); 
    if (mimetype && extname) {
        return cb(null, true);
    } else {    
        cb('Error: Images Only!');
    }   
}
const upload = multer({
    storage: multer.memoryStorage(),
    limit:{fileSize:20 * 1024 * 1024}, // Limit file size to 200MB 
    fileFilter: (req, file, cb) => {
        checkfiletype(file, cb);
        }}
); // Initialize multer for parsing multipart/form-data


const USER_ID = "opstqdys3sbk";
const APP_ID = "anjali123";
const MODEL_ID = "general-image-recognition";
const MODEL_VERSION_ID = "aa7f35c01e0642fda5cf400f543e7c40";
const CLARIFAI_API_KEY="675106bef06a445f99c52694b3151b37";

const {ClarifaiStub, grpc} = require("clarifai-nodejs-grpc");

const stub = ClarifaiStub.grpc();

const metadata = new grpc.Metadata();
metadata.set("authorization", `Key ${CLARIFAI_API_KEY}`);

function predictImage(inputs) {
    return new Promise((resolve, reject) => { stub.PostModelOutputs(
    {
        // This is the model ID of a publicly available General model. You may use any other public or custom model ID.
        user_app_id: {
                    user_id: USER_ID,
                    app_id: APP_ID
                },
                model_id: MODEL_ID,
                version_id: MODEL_VERSION_ID,
        inputs: inputs
    },
    metadata,
    (err, response) => {
        if (err) {
           reject("Error: " + err);
            return;
        }

        if (response.status.code !== 10000) {
           reject("Received failed status: " + response.status.description + "\n" + response.status.details);
            return;
        }

        let results = [];
        for (const c of response.outputs[0].data.concepts) {
            //console.log(c.name + ": " + c.value);
            results.push({name: c.name, value: c.value});   
        }

        resolve(results);
    }
); });
}


// post api /predict
router.post('/', async (req, res) => { 
     try{
        const {imageUrl} = req.body;
        if(!imageUrl){
            return res.status(400).json({error: "Image URL is required"});
        }       

        const inputs = [
            {
                data: {
                    image: {
                        url: imageUrl
                    }
                }
            }
        ];  
        const predictionresult = await predictImage(inputs);
        return res.json({predictionresult});
     }
     catch(error){
        console.error("Error during prediction:", error);
        return res.status(500).json({error: "Internal Server Error"});
     }  
 })

//post api /predict/upload
router.post('/upload', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "Image file is required" });
        }
        const imageBase64 = req.file.buffer.toString('base64');
        const inputs = [
            {
                data: {
                    image: {
                        base64: imageBase64
                            
                    }
                }
            }

        ];
        const predictionresult = await predictImage(inputs);
        return res.json({ predictionresult });
    }
    catch (error) {
        console.error("Error during prediction:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});
 
 
// GET /predict/related-images/:concept

router.get('/related-images/:concept', async (req, res) => {
    try {
        const concept = req.params.concept;
        if (!concept) return res.status(400).json({ error: "Concept is required" });

        // Fetch images from Unsplash
        const response = await axios.get(
            `https://api.unsplash.com/search/photos?query=${concept}&per_page=5`,
            {
                headers: {
                    Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`
                },
                responseType: 'json'
            }
        );

        // Convert each image to base64
        const images = await Promise.all(
            response.data.results.map(async (img) => {
                try {
                    const imgResp = await axios.get(img.urls.small, { responseType: 'arraybuffer' });
                    const base64 = Buffer.from(imgResp.data, 'binary').toString('base64');
                    const mimeType = imgResp.headers['content-type'] || 'image/jpeg';
                    return `data:${mimeType};base64,${base64}`;
                } catch (err) {
                    return null;
                }
            })
        );

        return res.json({ images: images.filter(Boolean) }); 
    } catch (error) {
        console.error("Error fetching related images from Unsplash:", error.response?.data || error.message);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

module.exports = router;