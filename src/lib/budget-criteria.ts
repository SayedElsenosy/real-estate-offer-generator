import {z} from "zod";
export const budgetFields=z.object({
 projectIds:z.array(z.string().max(80)).max(20),
 category:z.enum(["all","commercial","office","clinic","residential","apartment","duplex","villa"]),
 floor:z.string().max(80),
 maxDown:z.number().finite().min(0).max(1e12).nullable(),
 maxPayment:z.number().finite().min(0).max(1e12).nullable(),
 maxPrice:z.number().finite().min(0).max(1e12).nullable(),
 minArea:z.number().finite().min(0).max(1e7).nullable(),
 maxArea:z.number().finite().min(0).max(1e7).nullable(),
 minYears:z.number().finite().min(0).max(30).nullable(),
 frequency:z.enum(["any","monthly","quarterly"]),
 equivalent:z.boolean(),
 sort:z.enum(["payment","down","longest","price"])
}).strict();
export const budgetCriteria=budgetFields.refine(x=>x.minArea===null||x.maxArea===null||x.minArea<=x.maxArea,{message:"Area range is reversed"}).refine(x=>x.maxPayment===null||x.frequency!=="any",{message:"Choose a payment frequency for the payment budget"});
export type BudgetCriteria=z.infer<typeof budgetCriteria>;
export const blankCriteria:BudgetCriteria={projectIds:[],category:"all",floor:"",maxDown:null,maxPayment:null,maxPrice:null,minArea:null,maxArea:null,minYears:null,frequency:"any",equivalent:false,sort:"payment"};
export const aiIntent=z.object({criteria:budgetCriteria,clarification:z.string().max(500)}).strict();
