const mongoose= require("mongoose");
const {getAdminProducts,addAdminProducts,getAdminProductById,editAdminProduct,softDeleteAdminProduct,restoreAdminProduct}=require("../services/adminProductService");
const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const Product = require("../models/products");

async function getAdminProductsController(req,res,next){
    try{
        const{search,categoryId,brandId,formatId,stockStatus,page="1",limit="3",sortBy="newest"}=req.query;

        if( search !== undefined && typeof search !== "string"){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.SEARCH_NOT_STRING})
        }

        const cleanedSearch= search?.trim() || "";


        if(categoryId && !mongoose.Types.ObjectId.isValid(categoryId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_CATEGORY_ID});
        }

        if(formatId && !mongoose.Types.ObjectId.isValid(formatId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_FORMAT_ID});
        }

        if(brandId && !mongoose.Types.ObjectId.isValid(brandId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_BRAND_ID});
        }

        const allowedStockStatus=["inStock","lowStock","outOfStock"];

        if(stockStatus !== undefined && !allowedStockStatus.includes(stockStatus)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_STOCK_STATUS});
        }

        const allowedSortOptions=["newest", "nameAZ", "nameZA", "priceLowHigh", "priceHighLow"];

        if(!allowedSortOptions.includes(sortBy)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_SORT_OPTION})
        }

        const currentPage= Number(page);
        const itemsPerPage=Number(limit);

        if(!Number.isInteger(currentPage) || currentPage < 1 || currentPage >100){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false, message:RESPONSE_MESSAGES.INVALID_PAGE_NUMBER})
        }

        if(!Number.isInteger(itemsPerPage) || itemsPerPage <1 || itemsPerPage >100){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false, message:RESPONSE_MESSAGES.INVALID_LIMIT});
        }

        const result= await getAdminProducts({
            search:cleanedSearch,
            categoryId,
            brandId,
            formatId,
            stockStatus,
            page:currentPage,
            limit:itemsPerPage,
            sortBy
        })

        const totalPages= Math.ceil(result.totalProducts/ itemsPerPage);

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            data:{
                products:result.products,
                pagination:{
                    currentPage,
                    itemsPerPage,
                    totalProducts:result.totalProducts,
                    totalPages
                }
            }
        })


    }catch(error){
        next(error)
    }
}

async function addAdminproductsController(req,res,next){
    try{
        const{
            name,
            description,
            categoryId,
            brandId,
            features,
            formatId,
            isPopular,
            warranty,
            variantSku,
            weight,
            size,
            grade,
            color,
            type,
            price,
            stock
        }=req.body;

        const images= (req.files || []).map((file)=>file.filename);

        if(!name?.trim() && !description?.trim() && !brandId && !categoryId && formatId){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PRODUCT_DETAILS_REQUIRED});
        }

        if(!name?.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,messages:RESPONSE_MESSAGES.PRODUCT_NAME_REQUIRED});
        }

        const duplicateProduct=await Product.findOne({name}).collation({locale:"en",strength:1})

        if(duplicateProduct){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.PRODUCT_ALREADY_EXISTS
            })
        }

        if(!/[\p{L}]/u.test(name)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.PRODUCT_INVALID
            })
        }

        if(!description?.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PRODUCT_DESCRIPTION_REQUIRED});
        }

        if(!/[\p{L}]/u.test(description)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.DESCRIPTION_INVALID
            })
        }

        if(!categoryId){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.SELECT_CATEGORY});
        }

        if(!mongoose.Types.ObjectId.isValid(categoryId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_ID});
        }

        if(images.length<3){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PRODUCT_IMAGES_WANT_LEAST});
        }

        function getArray(value){
            if(value === undefined){
                return []
            }else if(Array.isArray(value)){
                return value;
            }else{
                return [value];
            }
        }

        const variantSkus=getArray(variantSku);
        const weights=getArray(weight);
        const sizes=getArray(size);
        const grades=getArray(grade);
        const colors=getArray(color);
        const types=getArray(type);
        const prices=getArray(price);
        const stocks=getArray(stock);

        if(variantSkus.length===0){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.REQUIRED_VARIANT});
        }

        const variants= variantSkus.map((sku, index)=>({
            variantSku: sku?.trim(),
            weight: weights[index]?.trim(),
            size:sizes[index]?.trim(),
            grade:grades[index] === undefined || grades[index] === "" ? undefined : Number(grade[index]),
            color:colors[index]?.trim(),
            type:types[index]?.trim(),
            price:Number(prices[index]),
            stock:Number(stocks[index])
        }));

        for(let i=0;i<variants.length;i++){
            if(!variants[i].variantSku){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.SKU_REQUIRED});
            }

            if(!prices[i] || prices[i].trim()===""){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PRICE_REQUIRED});
            }


            if(!Number.isFinite(variants[i].price)){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PRICE});
            }

            if(variants[i].price <0){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PRICE});
            }

            if(!stocks[i] || stocks[i].trim()===""){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.STOCK_REQUIRED});
            }

            if(!Number.isFinite(variants[i].stock)){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,messages:RESPONSE_MESSAGES.STOCK_NOT_VALID_NUMBER});
            }

            if(!Number.isInteger(variants[i].stock) || variants[i].stock < 0){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.STOCK_NOT_VALID_NUMBER})
            }

if (grades[i] !== undefined && grades[i].trim() !== "") {
    if (!Number.isFinite(variants[i].grade)) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            message: RESPONSE_MESSAGES.GRADE_NEED_VALID_NUMBER
        });
    }
}

        }

            const skuList= variants.map((variant)=>variant.variantSku);

            if(new Set(skuList).size !== skuList.length){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.SKU_MUST_DIFFERENT});
            }

        const productData = {
                name:name.trim(),
                description:description.trim(),
                categoryId,
                brandId,
                formatId,
                images,
                features:features ? features.split("\n").map((feature)=>feature.trim()).filter(Boolean) :[],
                isPopular:isPopular === "on",
                warranty:warranty?.trim(),
                variants
            }

        const product =await addAdminProducts(productData);

        return res.status(HTTP_STATUS.CREATED).json({success:true,message:RESPONSE_MESSAGES.PRODUCT_ADDED,productId:product._id})
    

    }catch(error){
        return next(error)
    }
}

async function getAdminProductIdController(req,res,next){
    try{
        const {id}=req.params;

        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_ID});
        }

        const product=await getAdminProductById(id);

        if(!product){
            return res.status(HTTP_STATUS.NOT_FOUND).json({success:false,message:RESPONSE_MESSAGES.PRODUCT_NOT_FOUND});
        }

        return res.status(HTTP_STATUS.OK).json({success:true,data:product});
    }catch(error){
        next(error)
    }
}

async function editAdminProductController(req,res,next){
    try{
        const {id}=req.params;

        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PRODUCT_ID});
        }

        const {
            name,
            description,
            categoryId,
            brandId,
            formatId,
             existingImages,
            isPopular,
            variantSku,
            features,
            warranty,
            weight,
            size,
            grade,
            color,
            type,
            price,
            stock

        }=req.body

        const uploadedImages= (req.files || []).map((file)=>file.filename);

                if(!name?.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,messages:RESPONSE_MESSAGES.PRODUCT_NAME_REQUIRED});
        }
        const duplicateProduct=await Product.findOne({name,_id:{ne:id}}).collation({locale:"en",strength:2})

        if(duplicateProduct){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.PRODUCT_ALREADY_EXISTS
            })
        }
                if(!/[\p{L}]/u.test(name)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.PRODUCT_INVALID
            })
        }

        if(!description?.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PRODUCT_DESCRIPTION_REQUIRED});
        }

                if(!/[\p{L}]/u.test(description)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.DESCRIPTION_INVALID
            })
        }

        if(!categoryId){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.SELECT_CATEGORY});
        }

        if(!mongoose.Types.ObjectId.isValid(categoryId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_ID});
        }

        function getArray(value){
            if(value === undefined){
                return []
            }else if(Array.isArray(value)){
                return value;
            }else{
                return [value];
            }
        }

        const variantSkus=getArray(variantSku);
        const weights=getArray(weight);
        const sizes=getArray(size);
        const grades=getArray(grade);
        const colors=getArray(color);
        const types=getArray(type);
        const prices=getArray(price);
        const stocks=getArray(stock);

        if(variantSkus.length===0){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.REQUIRED_VARIANT});
        }

        const variants= variantSkus.map((sku, index)=>({
            variantSku: sku?.trim(),
            weight: weights[index]?.trim(),
            size:sizes[index]?.trim(),
            grade:grades[index] === undefined || grades[index] === "" ? undefined : Number(grade[index]),
            color:colors[index]?.trim(),
            type:types[index]?.trim(),
            price:Number(prices[index]),
            stock:Number(stocks[index])
        }));

        for(let i=0;i<variants.length;i++){
            if(!variants[i].variantSku){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.SKU_REQUIRED});
            }

            if(!prices[i] || prices[i].trim()===""){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PRICE_REQUIRED});
            }


            if(!Number.isFinite(variants[i].price)){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PRICE});
            }

            if(variants[i].price <0){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PRICE});
            }

            if(!stocks[i] || stocks[i].trim()===""){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.STOCK_REQUIRED});
            }

            if(!Number.isFinite(variants[i].stock)){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,messages:RESPONSE_MESSAGES.STOCK_NOT_VALID_NUMBER});
            }

            if(!Number.isInteger(variants[i].stock) || variants[i].stock < 0){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.STOCK_NOT_VALID_NUMBER})
            }

if (grades[i] !== undefined && grades[i].trim() !== "") {
    if (!Number.isFinite(variants[i].grade)) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            message: RESPONSE_MESSAGES.GRADE_NEED_VALID_NUMBER
        });
    }
}

        }

            const skuList= variants.map((variant)=>variant.variantSku);

            if(new Set(skuList).size !== skuList.length){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.SKU_MUST_DIFFERENT});
            }

            const existingProduct = await getAdminProductById(id);

        if (!existingProduct) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: RESPONSE_MESSAGES.PRODUCT_NOT_FOUND
            });
        }

        let retainedImages=existingProduct.images || [];

        if(existingImages !==undefined){
            try{
                retainedImages=JSON.parse(existingImages);
            }catch{
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success:false,
                    message:RESPONSE_MESSAGES.INVALID_IMAGES
                })

            }
        }

        const finalImages=[...retainedImages,...uploadedImages];

        if (finalImages.length < 3) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: RESPONSE_MESSAGES.PRODUCT_IMAGES_WANT_LEAST
    });
}        

        const productData = {
                name:name.trim(),
                description:description.trim(),
                categoryId,
                brandId,
                formatId,
                images:finalImages,
                features:features ? JSON.parse(features) :[],
                isPopular:isPopular === "true",
                warranty:warranty?.trim(),
                variants
            }
            
            await editAdminProduct(id,productData);

            return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PRODUCT_ADDED});

    }catch(error){
        next(error)
    }
}

async function softDeleteAdminProductController(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: RESPONSE_MESSAGES.INVALID_PRODUCT_ID
            });
        }

        const deletedProduct = await softDeleteAdminProduct(id);

        if (!deletedProduct) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: RESPONSE_MESSAGES.PRODUCT_NOT_FOUND
            });
        }

        return res.status(HTTP_STATUS.OK).json({
            success: true,
            message: RESPONSE_MESSAGES.PRODUCT_UNLISTED
        });
    } catch (error) {
        next(error);
    }
}

async function restoreAdminProductController(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: RESPONSE_MESSAGES.INVALID_PRODUCT_ID
            });
        }

        const restoredProduct = await restoreAdminProduct(id);

        if (!restoredProduct) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: RESPONSE_MESSAGES.PRODUCT_NOT_FOUND
            });
        }

        return res.status(HTTP_STATUS.OK).json({
            success: true,
            message: RESPONSE_MESSAGES.PRODUCT_RESTORED
        });
    } catch (error) {
        next(error);
    }
}





module.exports={getAdminProductsController,addAdminproductsController,getAdminProductIdController,editAdminProductController,softDeleteAdminProductController,restoreAdminProductController}