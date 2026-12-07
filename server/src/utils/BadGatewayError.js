import { AppError } from "./AppError.js";

export default class BadGatewayError extends AppError {
    constructor(message){
        super(502, message)
    }
}