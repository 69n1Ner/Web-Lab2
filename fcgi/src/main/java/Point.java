import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

public class Point {
    private int x;
    private double y;
    private double r;
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private boolean isHit;

    public Point(){}

    public Point(int x, double y,double r, boolean isHit) {
        this.isHit = isHit;
        this.r = r;
        this.x = x;
        this.y = y;
    }

    public void setHit() {
        this.isHit = HitChecker.isHit(x,y,r);
    }

    public double getR() {
        return r;
    }

    public int getX() {
        return x;
    }

    public double getY() {
        return y;
    }
}
