import java.util.List;

public class ResponsePoints extends IResponseBody{
    private List<Point> points;

    public ResponsePoints (){}

    public ResponsePoints(PointsWrapper points){
        this.points = points.points();
    }

    public List<Point> getPoints() {
        return points;
    }
}
