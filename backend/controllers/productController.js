const { default: mongoose, isValidObjectId } = require("mongoose");
const productService=require("../services/productService");
const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");

async function getProducts(req,res,next){
    try{
        const{categoryId,brandId,formatId,minPrice,maxPrice,stockStatus,search,page=1,limit=4,sortBy="newest"}=req.query;

        if(categoryId && !mongoose.Types.ObjectId.isValid(categoryId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_CATEGORY_ID})
        }

        if(brandId && !mongoose.Types.ObjectId.isValid(brandId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_BRAND_ID})
        }

        if(formatId && !mongoose.Types.ObjectId.isValid(formatId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_FORMAT_ID});
        }

        if(stockStatus && !["inStock","outOfStock"].includes(stockStatus)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_STOCK_STATUS})
        }

        const allowedSorts=["priceLowHigh","priceHighLow","nameZA","nameAZ","newest"];

        if(!allowedSorts.includes(sortBy)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_SORT_OPTION});
        }

        const currentPage=Number(page)

        if(!Number.isInteger(currentPage) || currentPage < 1){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PAGE_NUMBER})
        }

        const itemsPerPage=Number(limit);

        if(!Number.isInteger(itemsPerPage) || itemsPerPage < 1 || itemsPerPage > 100){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_LIMIT})
        }

        const minimumPrice= minPrice !== undefined ? Number(minPrice) : undefined;

        if(minPrice !== undefined && (!Number.isFinite(minimumPrice) || minimumPrice < 0)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_MINIMUM_PRICE})
        }

        const maxmumPrice= maxPrice !== undefined ? Number(maxPrice) : undefined;

        if(maxmumPrice !== undefined && (!Number.isFinite(maxmumPrice) || maxmumPrice < 0)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_MAXMUM_PRICE});
        }

        if(minimumPrice !== undefined && maxmumPrice!==undefined && minimumPrice > maxmumPrice){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.MIMIMUM_PRICE_TOO_HIGH});
        }

        if(search && !/^[a-zA-Z0-9 ]+$/.test(search)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.SYMBOL_NOT_ALLWOED
            })
        }

        const result=await productService.getProducts({
            categoryId,brandId,formatId,minPrice:minimumPrice,maxPrice:maxmumPrice,stockStatus,search:search?.trim(),page:currentPage,limit:itemsPerPage,sortBy
        });

        const totalPages=Math.ceil(result.totalProducts/itemsPerPage);

        return res.status(HTTP_STATUS.OK).json({success:true,products:result.productsList,
            pagination:{currentPage,itemsPerPage,totalProducts:result.totalProducts,totalPages},
            filters:result.filters
        })

    }catch(error){
        next(error)
    }
}

async function getProductDetails(req,res,next){
    try{
        const{id}=req.params;

        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_PRODUCT_ID
            })
        }

        const product=await productService.getProductDetails(id);

        if(!product || !product.categoryId){
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success:false,
                message:RESPONSE_MESSAGES.PRODUCT_NOT_FOUND
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            product
        });


    }catch(error){
        return next(error)

    }
}

async function getRating(req,res,next){
    try{
        const {id}=req.params

        if(!isValidObjectId(id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_ID});
        }

        const rating=await productService.getRating(id);

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            averageRating:rating.averageRating,
            ratingCount:rating.ratingCount,
        })
    }catch(error){
        next(error)
    }
}

async function getUserRating(req,res,next){
    try{
        const {id}=req.params;

        if(!isValidObjectId(id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_ID})
        }

        const userRating=await productService.getUserRating(id,req.session.userId);

        return res.status(HTTP_STATUS.OK).json({
            success:true,userRating:userRating?{
                rating:userRating.rating,
                review:userRating.review,
                id:userRating._id
            }: null
        })
    }catch(error){
        next(error)

    }
}

async function updateRating(req,res,next){
    try{
        const {id}=req.params;
        const {rating, review}=req.body;
        const userid=req.session.userId

        if(!isValidObjectId(id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        if(!Number.isInteger(rating) || rating <1 || rating >5){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_RATING
            })
        }

        if(typeof review !== "string" || !review.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.REVIEW_NEED
            })
        }

        if(review.trim().length > 1000){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.REVIEW_LIMIT_EXCEED
            })
        }

        const saved= await productService.updateRating(
            id,
            userid,
            rating,
            review.trim()
        )

        return res.status(HTTP_STATUS.CREATED).json({
            success:true,
            message:RESPONSE_MESSAGES.FEEDBACK_SAVED,
            rating:saved.rating,
            review:saved.review
        })

    }catch(error){
        if(error.code === 11000){
            return res.status(HTTP_STATUS.CONFLICT).json({
                success:false,
                message:RESPONSE_MESSAGES.RATING_ALREADY_UPDATED
            })
        }
        next(error)
    }
}

async function getReviewRating(req,res,next){
    try{
        const {id}=req.params;
        const {page=1,limit=3}=req.query

        if(!isValidObjectId(id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        const currentPage=Number(page);

        if(!Number.isInteger(currentPage) || currentPage < 1){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_PAGE_NUMBER
            })
        }

        const itemsPerPage=Number(limit);

        if(!Number.isInteger(itemsPerPage) || itemsPerPage < 1 || itemsPerPage > 100){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_LIMIT
            })
        }

        const result=await productService.getReviewRating(id,currentPage,itemsPerPage);

        const totalPages=Math.ceil(result.totalReviewsRating/itemsPerPage);

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            reviews:result.ReviewsRating,
            pagination:{
                currentPage,
                itemsPerPage,
                totalReviewsRating:result.totalReviewsRating,
                totalPages
            }
        })


    }catch(error){
        next(error)
    }
}


async function getRelatedProducts(req,res,next){
    try{
        const {id}=req.params;

        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        const relatedProducts=await productService.getRelatedProducts(id);

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            relatedProducts
        })
    }catch(error){
        next(error)
    }
}



module.exports={getProducts,getProductDetails,getRating,getUserRating,updateRating,getRelatedProducts,getReviewRating}