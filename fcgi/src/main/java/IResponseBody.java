import java.time.Instant;

public abstract class IResponseBody {
    private Instant date;
    private long workingTime;

    public String toJsonString(){
        return Main.mapper.writeValueAsString(this);
    }

    public void setDate(Instant date) {
        this.date = date;
    }

    public void setWorkingTime(long workingTime) {
        this.workingTime = workingTime;
    }

    @SuppressWarnings("unused")
    public Instant getDate() {
        return date;
    }

    @SuppressWarnings("unused")
    public long getWorkingTime() {
        return workingTime;
    }
}
