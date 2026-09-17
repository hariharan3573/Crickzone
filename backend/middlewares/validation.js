function signupvalidation(req,res,next){
    let {name,email,password}=req.body;

     email=email.trim()

    if(!name){
        return res.status(400).json({success:false,message:"name is required"});
    }

    if(!email || email.trim()===""){
        return res.status(400).json({success:false,message:"email is required"});
    }

    if(!password){
        return res.status(400).json({success:false,message:"password is required"});
    }

    const emailregax=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailregax.test(email)){
        return res.status(400).json({success:false,message:"please enter a vaild email"})
    }

        const passwordregax=/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

        if(!passwordregax.test(password)){
            return res.status(400).json({success:false,message:"Password must contain at least 6 characters, one uppercase letter, one lowercase letter, one number and one special character"})
        }

    next()
}

function loginvalidation(req,res,next){

    let {email,password}=req.body;

    email=email.trim()

    if(!email){
        return res.status(400).json({success:false,message:"email is required"});
    }

    if(!password){
        return res.status(400).json({success:false,message:"password is required"});
    }

    const emailregax=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailregax.test(email)){
        return res.status(400).json({success:false,message:"please enter a vaild email"})
    }

    next()
}



module.exports={signupvalidation,loginvalidation};