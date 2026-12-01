public class ResponseBodyError extends IResponseBody {
    private String error;

    public ResponseBodyError(String error){
        this.error = error;
    }

    @SuppressWarnings("unused")
    public String getError() {
        return error;
    }

    @SuppressWarnings("unused")
    public void setError(String error) {
        this.error = error;
    }

}
