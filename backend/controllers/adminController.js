const { default: mongoose } = require("mongoose");
const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const adminService=require("../services/adminService");


async function adminLogin(req,res,next){
    try{
        const{email,password}=req.body;

        if(!email){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.EMAIL_REQUIRED});
        }

        if(!password){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PASSWORD_REQUIRED});
        }

        const user=await adminService.adminLogin(email,password);

        req.session.userId=user._id;
        req.session.role=user.role;

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.LOGIN_SUCCESS});
    }catch(error){
        next(error)
    }
}

async function adminLogout(req,res,next){
    req.session.destroy((error)=>{
        if(error){
            return next (error);
        }
            res.clearCookie("connect.sid", {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        });

        res.clearCookie("connect.sid");

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.LOGOUT_SUCCESS});

    })
}

async function getAdminProfile(req,res,next){
    try{
        const admin=await adminService.getAdminProfile(req.session.userId);

        return res.status(HTTP_STATUS.OK).json({success:true,data:{name:admin.name,email:admin.email,profileImage:admin.profileImage}});
    }catch(error){
        next(error);
    }
}

async function changeAdminPassword(req,res,next){
    try{
        const {currentPassword,newPassword,confirmPassword}=req.body;

        if(!currentPassword){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PASSWORD_REQUIRED});
        }

        if(!newPassword){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PASSWORD_REQUIRED});
        }

        if(newPassword !== confirmPassword){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PASSWORDS_NOT_MATCH});
        }

        const passwordPattern=/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

        if(!passwordPattern.test(newPassword)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PASSWORD});
        }

        await adminService.changeAdminPassword(req.session.userId,currentPassword,newPassword);

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PASSWORD_CHANGED_SUCCESS});
    }catch(error){
        next(error);
    }
}

async function updateAdminProfileImage(req,res,next){
    try{
        if(!req.file){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PROFILE_IMAGE_REQUIRED});
        }

        const imagePath=`/uploads/profiles/${req.file.filename}`;

        const admin=await adminService.updateAdminProfileImage(req.session.userId,imagePath);

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PROFILE_IMAGE_UPDATED,data:{profileImage:admin.profileImage}})
    }catch(error){
        next(error);
    }
}

async function deleteAdminProfileImage(req,res,next){
    try{
        await adminService.deleteAdminProfileImage(req.session.userId);

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PROFILE_IMAGE_DELETED});
    }catch(error){
        next(error);
    }
}

async function getAllCustomers(req,res,next){
    try{
        const {search="",status="all",filter="all",page=1,limit=10}=req.query;

        const currentPage=Math.max(Number(page) || 1,1);
        const itemsPerPage=Math.min(Math.max(Number(limit) || 10, 1),100)
        const skip=(currentPage - 1) * itemsPerPage;

        if (status !== "all" && status !== "active" && status !== "blocked") {
            return res.status(400).json({
                success: false,
                message: "Invalid customer status"
            });
        }

        if ( filter !== "all" && filter !== "new_this_month") {
            return res.status(400).json({
                success: false,
                message: "Invalid customer filter"
            });
        }

        const result=await adminService.getAllCustomers(search,status,filter,itemsPerPage,skip)


        const data=result.customers.map((customer)=>{
            return{
            _id:customer._id,
            customer:customer.name,
            email:customer.email,
            profileImage:customer.profileImage,
            isBlocked:customer.isBlocked,
            joiningdate:customer.createdAt
            }
        })

        const totalPages=Math.ceil(result.totalCustomers/itemsPerPage);

        res.status(HTTP_STATUS.OK).json({
            success:true,data,pagination:{
                currentPage,limit:itemsPerPage,totalCustomers:result.totalCustomers,totalPages
            }
        })

    }catch(error){
        next(error);
    }
}


async function getCustomerDetails(customerId){
    const customer=await User.findOne({_id:customerId,role:"user"},{password:0,googleId:0,facebookId:0}).lean();

    if(!customer){
        return null
    }

    return customer;
}

async function updateCustomerStatus(req,res,next){
    try{
        const {customerId}=req.params;
        const {isBlocked}=req.body;

        if(!mongoose.Types.ObjectId.isValid(customerId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_ID});
        }

        if(typeof isBlocked !== "boolean"){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_BOOLEAN});
        }

        const customer= await adminService.updateCustomerStatus(customerId,isBlocked);



        res.status(HTTP_STATUS.OK).json({success:true,message: isBlocked ? "customer blocked successfully" : "customer unblocked successfully",
            data:{isBlocked:customer.isBlocked}
        })

    }catch(error){
        next(error)
    }
}

async function customerUser(req,res,next){
    const {customer}=req.body;

    customerId=await adminService.currentUser(customer);

    return res.st
}

module.exports={adminLogin,adminLogout,getAdminProfile,changeAdminPassword,updateAdminProfileImage,deleteAdminProfileImage,getAllCustomers,updateCustomerStatus,getCustomerDetails};