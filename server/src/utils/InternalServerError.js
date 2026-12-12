import { AppError } from "./AppError.js";

export default class InternalServerError extends AppError {
    constructor(message){
        super(500, message)
    }
}