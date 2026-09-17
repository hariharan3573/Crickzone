const { default: mongoose } = require("mongoose")
const mongosh=require("mongoose")
require("dotenv").config()

async function connectDB(){
    try{
        await mongoose.connect(process.env.MONGODB_URI)
        console.log("mongodb server is connected")
    }catch(error){
        console.error("mongodb server is failed to connect",error.message)
    }
    
}

module.exports=connectDB