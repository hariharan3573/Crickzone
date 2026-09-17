const router=(req,res)=>{
    res.status(404).json({"sucess":false,"message":"router not found"});
}

module.exports=router;
