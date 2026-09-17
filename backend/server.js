const connectDB=require("./config/db")
const app=require("./app")

connectDB()

app.listen(5000,()=>{
    console.log("server is running on the http://localhost:5000")
});

