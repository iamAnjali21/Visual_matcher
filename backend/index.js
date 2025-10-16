const express = require('express');
const cors=require('cors');
const bodyParser = require('body-parser');

const app=express();
//app.use(bodyParser.json());
app.use(express.json());
app.use(cors());
const predictRoute = require('./routes/predict');
app.use('/predict', predictRoute);


app.listen(5000,()=>{
    console.log("Server is running on port 5000");
});