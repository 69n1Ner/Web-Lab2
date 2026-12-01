import java.util.List;

public class ResponsePoints extends IResponseBody{
    private List<Point> points;

    @SuppressWarnings("unused")
    public ResponsePoints (){}

    public ResponsePoints(PointsWrapper points){
        this.points = points.points();
    }

    @SuppressWarnings("unused")
    public List<Point> getPoints() {
        return points;
    }
}
